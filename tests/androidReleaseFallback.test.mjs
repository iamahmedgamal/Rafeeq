import test from 'node:test'
import assert from 'node:assert/strict'
import { handleAndroidRelease, REQUEST_TIMEOUT_MS, STORED_MAX_MS } from '../server/_androidRelease.js'

// 21 Dec 2026: every call to the release endpoint answered 503 while GitHub was slow, and the app reads this endpoint to
// learn that there is an update at all - on an update day that means nobody is told. The endpoint now retries once, waits
// nine seconds instead of three and a half, and serves the last verified release it stored instead of refusing.
const fakeRes = () => {
  const out = { code: 0, body: null, headers: {} }
  return { setHeader: (k, v) => { out.headers[k] = v }, status: c => { out.code = c; return { json: b => { out.body = b; return out } } }, out }
}
const doc = (data) => async () => ({ ok: true, data })
const failing = async () => ({ ok: false, status: 500 })

test('the wait is long enough for the chain of lookups', () => {
  assert.equal(REQUEST_TIMEOUT_MS, 9000, 'three and a half seconds was the failure, not the network')
})

test('a stored release is served instead of 503 when GitHub cannot be read', async () => {
  const res = fakeRes()
  const verifiedAt = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const stored = { version: '2.12.0', build: 462, apkUrl: 'https://example.com/a.apk', verifiedAt }
  const realFetch = globalThis.fetch
  globalThis.fetch = failing
  try {
    await handleAndroidRelease(res, { readDoc: doc(stored) })
  } finally { globalThis.fetch = realFetch }
  assert.equal(res.out.code, 200, 'a device still learns there is a release')
  assert.equal(res.out.body.build, 462)
  assert.equal(res.out.body.stale, true, 'and the answer says it is a stored copy')
  assert.equal(res.out.body.verifiedAt, verifiedAt, 'with the day it was verified')
})

test('a stored copy older than a day is refused rather than served', async () => {
  const res = fakeRes()
  const verifiedAt = new Date(Date.now() - STORED_MAX_MS - 60000).toISOString()
  const realFetch = globalThis.fetch
  globalThis.fetch = failing
  try {
    await handleAndroidRelease(res, { readDoc: doc({ version: '2.12.0', build: 462, verifiedAt }) })
  } finally { globalThis.fetch = realFetch }
  assert.equal(res.out.code, 503, 'yesterday is not evidence of today')
})

test('with nothing stored and nothing readable it still refuses, and names the reason', async () => {
  const res = fakeRes()
  const realFetch = globalThis.fetch
  globalThis.fetch = failing
  try {
    await handleAndroidRelease(res, { readDoc: async () => ({ ok: false, status: 404 }) })
  } finally { globalThis.fetch = realFetch }
  assert.equal(res.out.code, 503)
  assert.ok(res.out.body.error, 'the refusal carries its reason')
})
