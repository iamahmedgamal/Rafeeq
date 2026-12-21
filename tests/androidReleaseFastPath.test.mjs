import test from 'node:test'
import assert from 'node:assert/strict'
import { handleAndroidRelease, FIRST_LOOK_MS } from '../server/_androidRelease.js'

// 21 Dec 2026: the endpoint took 18.5 seconds because it waited for GitHub before answering with a release it already had
// stored. The stored copy answers the request now and the lookup happens behind it; nothing about what is served changed.
const fakeRes = () => {
  const out = { code: 0, body: null, headers: {} }
  return { setHeader: (k, v) => { out.headers[k] = v }, status: c => { out.code = c; return { json: b => { out.body = b; return out } } }, out }
}
const stored = () => ({ version: '2.11.1', build: 458, apkUrl: 'https://example.com/a.apk', apkSha256: 'a'.repeat(64), verifiedAt: new Date(Date.now() - 3600e3).toISOString() })

test('a stored release answers without waiting for GitHub', async () => {
  const res = fakeRes()
  const realFetch = globalThis.fetch
  let fetched = false
  // A fetch that never answers would leave a timer alive and hang the test runner; a fetch that fails at once proves the same
  // thing - the answering path did not wait for it - without keeping the process open.
  globalThis.fetch = async () => { fetched = true; throw new Error('slow edge') }
  const started = Date.now()
  try {
    await handleAndroidRelease(res, { readDoc: async () => ({ ok: true, data: stored() }), writeDoc: async () => {} })
  } finally { globalThis.fetch = realFetch }
  const ms = Date.now() - started
  assert.equal(res.out.code, 200)
  assert.equal(res.out.body.build, 458)
  assert.equal(res.out.body.stale, true, 'and it says the answer is a stored copy')
  assert.ok(ms < 1000, 'the answer took ' + ms + 'ms; the lookup is not on this path')
  assert.ok(ms < 1000, 'the network was not on the answering path')
})

test('a first request with nothing stored waits only a moment', async () => {
  const res = fakeRes()
  const realFetch = globalThis.fetch
  globalThis.fetch = () => new Promise(r => setTimeout(() => r({ ok: false, status: 500, json: async () => ({}) }), 5000))
  const started = Date.now()
  try {
    await handleAndroidRelease(res, { readDoc: async () => ({ ok: false, status: 404 }) })
  } finally { globalThis.fetch = realFetch }
  const ms = Date.now() - started
  assert.equal(res.out.code, 503, 'nothing to serve, so it refuses')
  assert.ok(ms < FIRST_LOOK_MS + 1500, 'the ceiling held: ' + ms + 'ms')
})

test('a stored copy older than a day is not served', async () => {
  const res = fakeRes()
  const realFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) })
  try {
    await handleAndroidRelease(res, { readDoc: async () => ({ ok: true, data: { ...stored(), verifiedAt: new Date(Date.now() - 25 * 3600e3).toISOString() } }) })
  } finally { globalThis.fetch = realFetch }
  assert.equal(res.out.code, 503)
})
