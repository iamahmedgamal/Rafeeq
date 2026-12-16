import test from 'node:test'
import assert from 'node:assert/strict'
import { handleOwnerGrant } from '../server/_ownerGrantHandler.js'
import { ROOT_OWNER_EMAILS } from '../server/_ownerGrants.js'

const [root, rootTwo] = ROOT_OWNER_EMAILS

const res = () => {
  const out = { statusCode: 0, body: null }
  out.status = code => ({ json: body => { out.statusCode = code; out.body = body; return out } })
  return out
}
const boundary = ({ staff, existing = null, commitOk = true }) => {
  const commits = []
  const fetcher = async (url, init = {}) => {
    if (String(url).includes(':commit')) {
      commits.push(JSON.parse(init.body).writes)
      return { ok: commitOk, status: commitOk ? 200 : 403, text: async () => 'PERMISSION_DENIED: caller lacks datastore write' }
    }
    if (existing === null) return { ok: false }
    return { ok: true, json: async () => ({ fields: { active: { booleanValue: existing.active === true } } }) }
  }
  return {
    commits,
    deps: {
      requireStaffFn: async () => staff,
      serviceAccount: () => ({ project_id: 'rafeeq-test' }),
      accessToken: async () => 'token',
      fetcher
    }
  }
}

test('a root owner grants through the endpoint: one commit, two documents', async () => {
  const r = res()
  const b = boundary({ staff: { ok: true, email: root, role: 'owner' } })
  await handleOwnerGrant({ body: { action: 'owner_grant', email: 'New@Example.test' } }, r, b.deps)
  assert.equal(r.statusCode, 200)
  assert.equal(b.commits.length, 1)
  assert.equal(b.commits[0].length, 2)
  const grant = b.commits[0][0].update
  assert.match(grant.name, /ownerGrants\/new@example\.test$/)
  assert.equal(grant.fields.active.booleanValue, true)
  assert.equal(grant.fields.grantedBy.stringValue, root)
  const audit = b.commits[0][1].update
  assert.match(audit.name, /ownerAudit\//)
  assert.equal(audit.fields.by.stringValue, root)
})

test('a granted owner - or a plain staffer - cannot grant, and nothing is committed', async () => {
  for (const staff of [
    { ok: true, email: 'granted.owner@example.test', role: 'owner' },
    { ok: true, email: 'staffer@example.test', role: 'admin' }
  ]) {
    const r = res()
    const b = boundary({ staff })
    await handleOwnerGrant({ body: { action: 'owner_grant', email: 'friend@example.test' } }, r, b.deps)
    assert.equal(r.statusCode, 403)
    assert.equal(b.commits.length, 0)
  }
})

test('a revoked owner cannot grant: 403 and no commit, the same refusal a granted owner gets', async () => {
  const r = res()
  const b = boundary({ staff: { ok: true, email: 'revoked.owner@example.test', role: 'owner' } })
  await handleOwnerGrant({ body: { action: 'owner_grant', email: 'friend@example.test' } }, r, b.deps)
  assert.equal(r.statusCode, 403)
  assert.equal(b.commits.length, 0)
  // A revoked owner cannot revoke either: the refusal happens before the action is even read.
  const r2 = res()
  const b2 = boundary({ staff: { ok: true, email: 'revoked.owner@example.test', role: 'owner' }, existing: { active: true } })
  await handleOwnerGrant({ body: { action: 'owner_revoke', email: 'granted.owner@example.test' } }, r2, b2.deps)
  assert.equal(r2.statusCode, 403)
  assert.equal(b2.commits.length, 0)
})

test('a refused commit reports the upstream status and message, and still commits nothing', async () => {
  const r = res()
  const b = boundary({ staff: { ok: true, email: root, role: 'owner' }, commitOk: false })
  await handleOwnerGrant({ body: { action: 'owner_grant', email: 'refused@example.test' } }, r, b.deps)
  assert.equal(r.statusCode, 409)
  assert.equal(r.body.commit.status, 403)
  assert.match(r.body.commit.message, /PERMISSION_DENIED/)
  assert.equal(b.commits.length, 1)
})

test('no session is 401 and an unavailable service account is 503, both without a write', async () => {
  const r401 = res()
  const b401 = boundary({ staff: { ok: false, status: 401, error: 'Unauthorized' } })
  await handleOwnerGrant({ body: { action: 'owner_grant', email: 'a@b.test' } }, r401, b401.deps)
  assert.equal(r401.statusCode, 401)
  const r503 = res()
  const b503 = boundary({ staff: { ok: true, email: root, role: 'owner' } })
  await handleOwnerGrant({ body: { action: 'owner_grant', email: 'a@b.test' } }, r503, { ...b503.deps, serviceAccount: () => null })
  assert.equal(r503.statusCode, 503)
  assert.equal(b401.commits.length + b503.commits.length, 0)
})

test('a revocation goes through, and a commit that fails is not reported as done', async () => {
  const ok = res()
  const granted = boundary({ staff: { ok: true, email: rootTwo, role: 'owner' }, existing: { active: true } })
  await handleOwnerGrant({ body: { action: 'owner_revoke', email: 'gone@example.test' } }, ok, granted.deps)
  assert.equal(ok.statusCode, 200)
  assert.equal(granted.commits[0][0].update.fields.active.booleanValue, false)
  assert.equal(granted.commits[0][0].update.fields.revokedBy.stringValue, rootTwo)

  const failed = res()
  const broken = boundary({ staff: { ok: true, email: root, role: 'owner' }, commitOk: false })
  await handleOwnerGrant({ body: { action: 'owner_grant', email: 'a@b.test' } }, failed, broken.deps)
  assert.equal(failed.statusCode, 409)
  assert.equal(failed.body.ok, undefined)
})

test('the account API routes the two owner actions to the handler', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  assert.ok(src.includes("import { handleOwnerGrant } from '../server/_ownerGrantHandler.js'"))
  assert.ok(src.includes("req.body?.action === 'owner_grant' || req.body?.action === 'owner_revoke'"))
  assert.ok(src.includes('return handleOwnerGrant(req,res)'))
})

test('the dashboard watches its own grant and signs out when it is taken away', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../src/adminAuth.js', import.meta.url), 'utf8')
  assert.ok(src.includes("onSnapshot(doc(db,'ownerGrants',email)"))
  assert.ok(src.includes('onRevoked:()=>{signOut(auth)'))
})
