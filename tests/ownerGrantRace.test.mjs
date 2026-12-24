// Two owners granting at the same instant both read "no grant" and both commit, which leaves a duplicate audit
// row or a grant row written twice. The read already knows the row's updateTime, so the commit carries it as a
// precondition: a second writer's commit is refused instead of landing on top.
import test from 'node:test'
import assert from 'node:assert/strict'
import { runOwnerGrant } from '../server/_ownerGrantEndpoint.js'

const base = { action: 'owner_grant', target: 'second@example.com', actor: 'iamahmedgamal.ag@gmail.com', at: '2026-12-24T00:00:00.000Z' }

test('a grant written over a row that was read carries that row\'s updateTime', async () => {
  const seen = []
  const result = await runOwnerGrant({
    ...base,
    readGrant: async () => ({ active: false, updateTime: '2026-12-23T10:00:00.000000Z' }),
    commit: async writes => { seen.push(...writes); return { ok: true, status: 200 } }
  })
  assert.equal(result.ok, true)
  const grant = seen.find(w => w.path.startsWith('ownerGrants/'))
  assert.deepEqual(grant.currentDocument, { updateTime: '2026-12-23T10:00:00.000000Z' },
    'the grant row is written only if it is still the version that was read')
})

test('a grant written where no row exists is create-only', async () => {
  const seen = []
  await runOwnerGrant({
    ...base,
    readGrant: async () => null,
    commit: async writes => { seen.push(...writes); return { ok: true, status: 200 } }
  })
  const grant = seen.find(w => w.path.startsWith('ownerGrants/'))
  assert.deepEqual(grant.currentDocument, { exists: false },
    'a row that did not exist at read time must not be created twice')
})

test('the commit body carries the precondition to Firestore, not just to the planner', async () => {
  const { handleOwnerGrant } = await import('../server/_ownerGrantHandler.js')
  const bodies = []
  const res = { status(code) { this.code = code; return this }, json(body) { this.body = body; return this } }
  await handleOwnerGrant(
    { body: { ...base, email: base.target }, headers: {} },
    res,
    {
      requireStaffFn: async () => ({ ok: true, email: 'iamahmedgamal.ag@gmail.com', role: 'owner' }),
      serviceAccount: () => ({ project_id: 'p' }),
      accessToken: async () => 'token',
      fetcher: async (url, options) => {
        if (String(url).includes(':commit')) {
          bodies.push(JSON.parse(options.body))
          return { ok: true, status: 200, text: async () => '' }
        }
        return { ok: true, status: 200, json: async () => ({ fields: { active: { booleanValue: false } }, updateTime: '2026-12-23T10:00:00.000000Z' }) }
      }
    }
  )
  const grantWrite = bodies[0].writes.find(w => String(w.update?.name || '').includes('ownerGrants/'))
  assert.deepEqual(grantWrite.currentDocument, { updateTime: '2026-12-23T10:00:00.000000Z' },
    'Firestore is told which version it may write over')
})
