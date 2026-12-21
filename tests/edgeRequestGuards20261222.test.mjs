// Two guards on the edge entry point, both behavioural: the handler is built and called with a real Request.
// v6 (Ahmed's patch, 2026-12-21): an unknown sync-schools action must not fall through to a full writing sync,
// and a broken or oversized body must answer 400/413 instead of failing the function.
import test from 'node:test'
import assert from 'node:assert/strict'

process.env.FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'test-key'

const { onRequest } = await import('../functions/api/[[path]].js')
const { default: syncSchools } = await import('../api/sync-schools.js')

function ctx (path, init = {}) {
  return {
    request: new Request(`https://rafeeq-eg.pages.dev${path}`, init),
    env: {}
  }
}

function fakeRes () {
  const res = {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader (k, v) { res.headers[k.toLowerCase()] = v; return res },
    status (c) { res.statusCode = c; return res },
    json (p) { res.body = p; return res },
    send (p) { res.body = p; return res },
    end (p) { if (p !== undefined) res.body = p; return res },
    on () {}, resume () {}, destroy () {}
  }
  return res
}

test('an oversized request body answers 413 and never reaches the handler', async () => {
  const big = 'x'.repeat(1_000_001)
  const response = await onRequest(ctx('/api/account', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pad: big })
  }))
  assert.equal(response.status, 413)
  assert.equal((await response.json()).error, 'Payload too large')
})

test('a malformed JSON body answers 400 instead of throwing out of the function', async () => {
  const response = await onRequest(ctx('/api/account', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"broken": '
  }))
  assert.equal(response.status, 400)
  assert.equal((await response.json()).error, 'Invalid JSON')
})

test('a well-formed body is not caught by the guard', async () => {
  const response = await onRequest(ctx('/api/account?action=app_update', { method: 'GET' }))
  assert.notEqual(response.status, 413)
  assert.notEqual(response.status, 400)
})

// A staff call with an unknown action: the identity lookup is stubbed, everything else would hit the network.
function stubOwnerFetch () {
  const calls = []
  const original = globalThis.fetch
  globalThis.fetch = async (url) => {
    calls.push(String(url))
    if (String(url).includes('accounts:lookup')) {
      return new Response(JSON.stringify({ users: [{ email: 'rafeeqapp.eg@gmail.com', emailVerified: true, localId: 'uid-owner' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    throw new Error(`unexpected network call: ${url}`)
  }
  return { calls, restore () { globalThis.fetch = original } }
}

test('an unknown sync-schools action is refused before any sync work starts', async () => {
  const stub = stubOwnerFetch()
  try {
    const res = fakeRes()
    await syncSchools({ method: 'POST', headers: { authorization: 'Bearer stub' }, body: { action: 'sync-later' } }, res)
    assert.equal(res.statusCode, 400)
    assert.equal(res.body.error, 'Unknown action')
    // Only the identity lookup ran: no Firestore read, no write, no source fetch.
    assert.equal(stub.calls.length, 1)
    assert.match(stub.calls[0], /accounts:lookup/)
  } finally {
    stub.restore()
  }
})

test('the four real actions are still allowed through the guard', async () => {
  for (const action of ['sync', 'history', 'state', 'restore']) {
    const stub = stubOwnerFetch()
    try {
      const res = fakeRes()
      await syncSchools({ method: 'POST', headers: { authorization: 'Bearer stub' }, body: { action } }, res)
      assert.notEqual(res.statusCode, 400, `${action} must not be refused as unknown`)
      assert.notEqual(res.body && res.body.error, 'Unknown action')
    } finally {
      stub.restore()
    }
  }
})

test('an unauthenticated unknown action answers 401, not 400: the guard sits behind auth', async () => {
  const res = fakeRes()
  await syncSchools({ method: 'POST', headers: {}, body: { action: 'whatever' } }, res)
  assert.equal(res.statusCode, 401)
})
