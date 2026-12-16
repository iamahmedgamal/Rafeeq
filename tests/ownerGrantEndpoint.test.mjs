import test from 'node:test'
import assert from 'node:assert/strict'
import { ROOT_OWNER_EMAILS } from '../server/_ownerGrants.js'
import { runOwnerGrant } from '../server/_ownerGrantEndpoint.js'

const [root, rootTwo] = ROOT_OWNER_EMAILS
const AT = '2026-12-16T12:00:00.000Z'

const harness = ({ existing = null, commitOk = true } = {}) => {
  const calls = []
  const reads = []
  return {
    calls,
    reads,
    readGrant: async email => { reads.push(email); return existing },
    commit: async writes => { calls.push(writes); return commitOk }
  }
}

test('a root owner grants, and the grant and its event go out in one commit', async () => {
  const h = harness()
  const result = await runOwnerGrant({ action: 'owner_grant', target: 'New@Example.test', actor: root, at: AT, readGrant: h.readGrant, commit: h.commit })
  assert.equal(result.status, 200)
  assert.equal(h.calls.length, 1)
  const [grant, audit] = h.calls[0]
  assert.equal(grant.path, 'ownerGrants/new@example.test')
  assert.equal(grant.value.active, true)
  assert.equal(grant.value.grantedBy, root)
  assert.match(audit.path, /^ownerAudit\//)
  assert.deepEqual({ ...audit.value }, { action: 'owner_grant', email: 'new@example.test', by: root, at: AT })
})

test('the actor is the session, never the request body', async () => {
  const h = harness()
  const result = await runOwnerGrant({ action: 'owner_grant', target: 'x@example.test', actor: root, by: 'someone.else@example.test', at: AT, readGrant: h.readGrant, commit: h.commit })
  assert.equal(result.status, 200)
  assert.equal(h.calls[0][0].value.grantedBy, root)
  assert.equal(h.calls[0][1].value.by, root)
  assert.equal(JSON.stringify(h.calls).includes('someone.else'), false)
})

test('a granted owner cannot grant, and a revoked one cannot either - and nothing is written', async () => {
  for (const actor of ['granted@example.test', 'revoked@example.test']) {
    const h = harness()
    const result = await runOwnerGrant({ action: 'owner_grant', target: 'friend@example.test', actor, at: AT, readGrant: h.readGrant, commit: h.commit })
    assert.equal(result.status, 403)
    assert.equal(h.calls.length, 0)
    assert.equal(h.reads.length, 0)
  }
})

test('a revocation is an event on the same row, written with its audit event', async () => {
  const h = harness({ existing: { active: true } })
  const result = await runOwnerGrant({ action: 'owner_revoke', target: 'gone@example.test', actor: rootTwo, at: AT, readGrant: h.readGrant, commit: h.commit })
  assert.equal(result.status, 200)
  assert.equal(h.calls[0][0].value.active, false)
  assert.equal(h.calls[0][0].value.revokedBy, rootTwo)
  assert.equal(h.calls[0][1].value.action, 'owner_revoke')
  assert.equal('delete' in h.calls[0][0], false)
})

test('a repeated grant and a revocation of nothing are refused without a write', async () => {
  const already = harness({ existing: { active: true } })
  assert.equal((await runOwnerGrant({ action: 'owner_grant', target: 'a@example.test', actor: root, at: AT, readGrant: already.readGrant, commit: already.commit })).status, 409)
  assert.equal(already.calls.length, 0)
  const nothing = harness({ existing: { active: false } })
  assert.equal((await runOwnerGrant({ action: 'owner_revoke', target: 'a@example.test', actor: root, at: AT, readGrant: nothing.readGrant, commit: nothing.commit })).status, 409)
  assert.equal(nothing.calls.length, 0)
})

test('a failed commit is not reported as a grant', async () => {
  const h = harness({ commitOk: false })
  const result = await runOwnerGrant({ action: 'owner_grant', target: 'a@example.test', actor: root, at: AT, readGrant: h.readGrant, commit: h.commit })
  assert.equal(result.ok, false)
  assert.equal(result.status, 409)
})

test('an unknown action and a missing session are refused before anything is read or written', async () => {
  const h = harness()
  assert.equal((await runOwnerGrant({ action: 'promote', target: 'a@example.test', actor: root, at: AT, readGrant: h.readGrant, commit: h.commit })).status, 400)
  assert.equal((await runOwnerGrant({ action: 'owner_grant', target: 'a@example.test', actor: '', at: AT, readGrant: h.readGrant, commit: h.commit })).status, 401)
  assert.equal(h.calls.length, 0)
  assert.equal(h.reads.length, 0)
})

test('granting or revoking a root owner is refused in Arabic before any read or write', async () => {
  for (const action of ['owner_grant', 'owner_revoke']) {
    const h = harness({ existing: { active: true } })
    const result = await runOwnerGrant({ action, target: rootTwo, actor: root, at: AT, readGrant: h.readGrant, commit: h.commit })
    assert.equal(result.ok, false)
    assert.equal(result.status, 400)
    assert.match(result.error, /مالك أساسي/)
    assert.equal(h.reads.length, 0)
    assert.equal(h.calls.length, 0)
  }
})
