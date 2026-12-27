// 27 Dec 2026: the Go Bus refresh failed with `gobus network: no usable answer (HTTP 0)` and the day lost the whole
// operator. getJson asked once, with a 25s timeout, and a single network blip (fetch threw, timed out, or the body was
// not JSON) stopped the source for the day. These tests pin the rule that came out of it: a network failure is asked
// again, a refusal is not, and the number of asks is bounded.
import assert from 'node:assert/strict'
import test from 'node:test'
import { getJson } from '../scripts/transport-fetch.mjs'

const jsonResponse = body => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })

async function withFetch(fake, run) {
  const real = globalThis.fetch
  globalThis.fetch = fake
  try { return await run() } finally { globalThis.fetch = real }
}

test('a network failure is asked again, and the answer that arrives is the one used', async () => {
  let calls = 0
  const result = await withFetch(async () => {
    calls += 1
    if (calls < 3) throw new Error('ECONNRESET')
    return jsonResponse({ network: 'ok' })
  }, () => getJson('https://example.test/network', null, { backoffMs: 0 }))
  assert.equal(result.ok, true)
  assert.deepEqual(result.json, { network: 'ok' })
  assert.equal(calls, 3, 'the failed attempts were not asked again')
})

test('a network failure that never clears stops after three attempts and says status 0', async () => {
  let calls = 0
  const result = await withFetch(async () => { calls += 1; throw new Error('ETIMEDOUT') }, () => getJson('https://example.test/network', null, { backoffMs: 0 }))
  assert.equal(result.ok, false)
  assert.equal(result.status, 0)
  assert.equal(calls, 3, 'a dead network must cost three attempts, not more')
})

test('a refusal is not asked again', async () => {
  let calls = 0
  const result = await withFetch(async () => { calls += 1; return new Response('no', { status: 429 }) }, () => getJson('https://example.test/network', null, { backoffMs: 0 }))
  assert.equal(result.ok, false)
  assert.equal(result.status, 429)
  assert.equal(calls, 1, 'a 429 is the operator answering, and it is never retried')
})

test('an answer that is not JSON is asked again, not reported as a good read', async () => {
  let calls = 0
  const result = await withFetch(async () => {
    calls += 1
    if (calls === 1) return new Response('<html>500</html>', { status: 200, headers: { 'content-type': 'text/html' } })
    return jsonResponse({ network: 'ok' })
  }, () => getJson('https://example.test/network', null, { backoffMs: 0 }))
  assert.equal(result.ok, true)
  assert.equal(calls, 2)
})
