// Two guards on the edge entry point, both behavioural: the handler is built and called with a real Request.
// v6 (Ahmed's patch, 2026-12-21): an unknown sync-schools action must not fall through to a full writing sync,
// and a broken or oversized body must answer 400/413 instead of failing the function.
import test from 'node:test'
import assert from 'node:assert/strict'

process.env.FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'test-key'

const { onRequest } = await import('../functions/api/[[path]].js')
const { default: syncSchools, SYNC_ACTIONS } = await import('../api/sync-schools.js')
import { readFileSync } from 'node:fs'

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

// The declared length is the guard that actually protects memory: reading first and checking after would allocate
// the body the cap exists to refuse. A body stream that fails when read is the discriminator: if the body were read,
// buildReq would reject and the answer would be 500; a 413 means the length was refused without touching the body.
test('a declared content-length over the cap is refused before the body is read', async () => {
  const stream = new ReadableStream({ pull () { throw new Error('body must not be read') } })
  const request = new Request('https://rafeeq-eg.pages.dev/api/account', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'content-length': '2000000' },
    body: stream,
    duplex: 'half'
  })
  const response = await onRequest({ request, env: {} })
  assert.equal(response.status, 413, 'a 500 here means the body was read before its declared length was checked')
  assert.equal((await response.json()).error, 'Payload too large')
})

// A broken body stream is our failure, not the client's: 500 with a generic body, never "Invalid JSON".
test('a failure that is not a client mistake answers 500, not 400', async () => {
  const stream = new ReadableStream({ pull () { throw new Error('connection reset') } })
  const request = new Request('https://rafeeq-eg.pages.dev/api/account', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: stream,
    duplex: 'half'
  })
  const response = await onRequest({ request, env: {} })
  assert.equal(response.status, 500)
  assert.equal((await response.json()).error, 'Internal error')
})

// One list, read by the guard and pinned to the dispatch: adding an action to the dispatch without the list (or the
// other way round) fails here instead of answering 400 in production, silently.
test('every action in SYNC_ACTIONS is dispatched, and the guard reads that same list', () => {
  const src = readFileSync(new URL('../api/sync-schools.js', import.meta.url), 'utf8')
  assert.match(src, /if \(!SYNC_ACTIONS\.includes\(action\)\)/, 'the guard reads SYNC_ACTIONS, not its own copy of the list')
  assert.equal(SYNC_ACTIONS[0], 'sync', 'sync is the default and the writing path')
  for (const action of SYNC_ACTIONS.slice(1)) {
    assert.ok(src.includes(`if (action === '${action}')`), `${action} is in SYNC_ACTIONS but has no dispatch branch`)
  }
  const branchNames = [...src.matchAll(/if \(action === '([^']+)'\)/g)].map(m => m[1])
  for (const name of branchNames) {
    assert.ok(SYNC_ACTIONS.includes(name), `the dispatch branches on ${name} but the guard would refuse it`)
  }
})
