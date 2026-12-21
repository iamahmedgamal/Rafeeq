import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccountHandler } from '../api/account.js'

// 21 Dec 2026: the release endpoint answered 500 to every device for twenty minutes because the handler read `access`
// above the line that declared it - a ReferenceError, thrown before any try, in a file that parses perfectly. This test
// calls the route for real: a handler that cannot be reached is not fixed by reading it.
const call = async (action, { serviceAccount = () => null } = {}) => {
  const handler = createAccountHandler({
    fetcher: async () => ({ ok: false, status: 500, json: async () => ({}) }),
    serviceAccount,
    accessToken: async () => 'token',
    verifyToken: async () => ({ ok: false, status: 401 }),
    requireStaffFn: async () => ({ ok: false, status: 403 }),
    cronSecret: () => '',
  })
  const out = { code: 0, body: null, headers: {} }
  const res = {
    setHeader: (k, v) => { out.headers[k] = v },
    status(c) { out.code = c; return { json: b => { out.body = b; return out }, end: () => out } },
    end() { return out },
  }
  const req = { method: 'GET', query: { action }, headers: {}, body: {} }
  await handler(req, res)
  return out
}

test('the release route answers instead of throwing', async () => {
  const out = await call('android_release')
  assert.ok(out.code >= 200, 'the handler returned a status at all - a ReferenceError would have thrown here')
  assert.notEqual(out.code, 500, 'a broken route is the one thing this must never be')
})

test('the other read routes still answer', async () => {
  for (const action of ['app_update', 'pack_manifest', 'live_control']) {
    const out = await call(action)
    assert.ok(out.code >= 200 && out.code !== 500, action + ' answered ' + out.code)
  }
})

test('an unknown action is refused as a method problem, not a crash', async () => {
  const out = await call('not_an_action')
  assert.equal(out.code, 405)
})
