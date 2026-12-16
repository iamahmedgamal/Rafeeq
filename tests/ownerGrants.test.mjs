import test from 'node:test'
import assert from 'node:assert/strict'
import { ROOT_OWNER_EMAILS, isOwnerEmail, isRootOwner, normalizeEmail, planOwnerGrantWrite } from '../server/_ownerGrants.js'

const [root] = ROOT_OWNER_EMAILS

test('a root owner is answered without reading Firestore at all', async () => {
  let reads = 0
  const readGrant = async () => { reads += 1; return null }
  assert.equal(await isOwnerEmail(root, readGrant), true)
  assert.equal(reads, 0)
  assert.equal(await isOwnerEmail(root.toUpperCase(), readGrant), true)
  assert.equal(reads, 0)
})

test('an address outside the list costs exactly one read and follows the row', async () => {
  const seen = []
  const readGrant = async email => { seen.push(email); return { active: true } }
  assert.equal(await isOwnerEmail('Granted@Example.test', readGrant), true)
  assert.deepEqual(seen, ['granted@example.test'])
  assert.equal(await isOwnerEmail('granted@example.test', async () => ({ active: false })), false)
  assert.equal(await isOwnerEmail('granted@example.test', async () => null), false)
  assert.equal(await isOwnerEmail('granted@example.test', async () => ({})), false)
})

test('a missing identity is never an owner, and no reader is required for it', async () => {
  assert.equal(await isOwnerEmail('', async () => ({ active: true })), false)
  assert.equal(await isOwnerEmail(null), false)
  assert.equal(normalizeEmail('  A@B.test '), 'a@b.test')
  assert.equal(isRootOwner(root), true)
  assert.equal(isRootOwner('nobody@example.test'), false)
})

test('a grant is written with the actor from the session and a matching audit event', () => {
  const planned = planOwnerGrantWrite({ email: 'New@Example.test', action: 'grant', actor: root, at: '2026-12-16T12:00:00.000Z' })
  assert.equal(planned.ok, true)
  assert.deepEqual(planned.grant, { email: 'new@example.test', active: true, grantedAt: '2026-12-16T12:00:00.000Z', grantedBy: root })
  assert.deepEqual(planned.audit, { action: 'owner_grant', email: 'new@example.test', by: root, at: '2026-12-16T12:00:00.000Z' })
})

test('a revocation is an event on the same row, never a delete', () => {
  const planned = planOwnerGrantWrite({ email: 'new@example.test', action: 'revoke', actor: root, at: new Date('2026-12-16T13:00:00.000Z') })
  assert.equal(planned.ok, true)
  assert.equal(planned.grant.active, false)
  assert.equal(planned.grant.revokedAt, '2026-12-16T13:00:00.000Z')
  assert.equal(planned.grant.revokedBy, root)
  assert.equal(planned.audit.action, 'owner_revoke')
  assert.equal('delete' in planned, false)
})

test('an owner who was granted cannot grant or revoke anyone', () => {
  const escalated = planOwnerGrantWrite({ email: 'friend@example.test', action: 'grant', actor: 'granted@example.test', at: '2026-12-16T12:00:00.000Z' })
  assert.equal(escalated.ok, false)
  assert.equal(escalated.reason, 'not-root-owner')
  assert.equal(escalated.grant, undefined)
  assert.equal(escalated.audit, undefined)
})

test('a grant needs a real target, a real actor and a real action', () => {
  assert.equal(planOwnerGrantWrite({ email: '', action: 'grant', actor: root, at: '2026-12-16T12:00:00.000Z' }).reason, 'missing-identity')
  assert.equal(planOwnerGrantWrite({ email: 'a@b.test', action: 'grant', actor: '', at: '2026-12-16T12:00:00.000Z' }).reason, 'missing-identity')
  assert.equal(planOwnerGrantWrite({ email: 'a@b.test', action: 'promote', actor: root, at: '2026-12-16T12:00:00.000Z' }).reason, 'unknown-action')
  assert.equal(planOwnerGrantWrite({ email: 'a@b.test', action: 'grant', actor: root, at: '' }).reason, 'missing-time')
  assert.equal(planOwnerGrantWrite({ email: root, action: 'revoke', actor: root, at: '2026-12-16T12:00:00.000Z' }).reason, 'self-change')
})

test('the grant reader follows the row and treats a refusal as no grant', async () => {
  const { readOwnerGrant } = await import('../server/_ownerGrants.js')
  const ok = async () => ({ ok: true, json: async () => ({ fields: { active: { booleanValue: true } } }) })
  const off = async () => ({ ok: true, json: async () => ({ fields: { active: { booleanValue: false } } }) })
  const missing = async () => ({ ok: false, json: async () => ({}) })
  assert.deepEqual(await readOwnerGrant('A@B.test', { base: 'https://fs.test', headers: {}, fetcher: ok }), { active: true })
  assert.deepEqual(await readOwnerGrant('a@b.test', { base: 'https://fs.test', headers: {}, fetcher: off }), { active: false })
  assert.equal(await readOwnerGrant('a@b.test', { base: 'https://fs.test', headers: {}, fetcher: missing }), null)
  assert.equal(await readOwnerGrant('', { base: 'https://fs.test', headers: {}, fetcher: ok }), null)
})

test('the owner list is the root list plus the active grants, and a broken lookup loses only the grants', async () => {
  const { listOwnerEmails, ROOT_OWNER_EMAILS: roots } = await import('../server/_ownerGrants.js')
  const withGrants = async () => ({ ok: true, json: async () => ([
    { document: { name: 'projects/p/databases/(default)/documents/ownerGrants/granted@example.test' } },
    { document: { name: 'projects/p/databases/(default)/documents/ownerGrants/Second@Example.test' } }
  ]) })
  const list = await listOwnerEmails({ base: 'https://fs.test', headers: {}, fetcher: withGrants })
  assert.equal(list.length, roots.length + 2)
  assert.ok(list.includes('granted@example.test'))
  assert.ok(list.includes('second@example.test'))
  const broken = await listOwnerEmails({ base: 'https://fs.test', headers: {}, fetcher: async () => { throw new Error('offline') } })
  assert.deepEqual(broken, [...roots])
  const unparsable = await listOwnerEmails({ base: 'https://fs.test', headers: {}, fetcher: async () => ({ ok: true, json: async () => { throw new Error('bad body') } }) })
  assert.deepEqual(unparsable, [...roots])
})

test('a root owner cannot be granted or revoked through a grant row', () => {
  const [, otherRoot] = ROOT_OWNER_EMAILS
  for (const action of ['grant', 'revoke']) {
    const planned = planOwnerGrantWrite({ email: otherRoot.toUpperCase(), action, actor: root, at: '2026-12-16T12:00:00.000Z' })
    assert.equal(planned.ok, false)
    assert.equal(planned.reason, 'root-owner')
    assert.equal(planned.grant, undefined)
    assert.equal(planned.audit, undefined)
  }
})

test('the grant target has to be one plain email address', () => {
  for (const email of ['not-an-email', 'a/b@example.test', 'a@example', 'a b@example.test']) {
    assert.equal(planOwnerGrantWrite({ email, action: 'grant', actor: root, at: '2026-12-16T12:00:00.000Z' }).reason, 'invalid-email')
  }
})

test('the reason is carried by the audit event, not only by the replaceable grant row', () => {
  const planned = planOwnerGrantWrite({ email: 'new@example.test', action: 'grant', actor: root, at: '2026-12-16T12:00:00.000Z', note: '  شريك تشغيل  ' })
  assert.equal(planned.grant.note, 'شريك تشغيل')
  assert.equal(planned.audit.note, 'شريك تشغيل')
})
