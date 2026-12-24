// `lastFailure` was one variable for the whole module, so a request that failed for one reason could report the
// reason another request left behind - or clear it while the other request was still reading it. A serverless
// instance serves several requests in sequence, so the reason belongs to the request that saw it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handleAndroidRelease } from '../server/_androidRelease.js'

const source = readFileSync(new URL('../server/_androidRelease.js', import.meta.url), 'utf8')

const failing = status => async () => ({ ok: false, status, statusText: status === 403 ? 'Forbidden' : 'Server Error', headers: { get: () => null }, json: async () => ({}) })

function response() {
  return { headers: {}, setHeader() {}, status(code) { this.code = code; return this }, json(body) { this.body = body; return this } }
}

test('the 503 names this request\'s failure, not the one before it', async () => {
  const first = response()
  await handleAndroidRelease(first, {}, { fetcher: failing(403) })
  assert.equal(first.code, 503)
  assert.match(String(first.body.reason || ''), /403/)

  const second = response()
  await handleAndroidRelease(second, {}, { fetcher: failing(500) })
  assert.equal(second.code, 503)
  assert.match(String(second.body.reason || ''), /500/, 'the second request reports its own failure')
  assert.doesNotMatch(String(second.body.reason || ''), /403/, 'and never the first request\'s')
})

test('a request that answers from a stored release does not inherit a failure at all', async () => {
  const failed = response()
  await handleAndroidRelease(failed, {}, { fetcher: failing(403) })
  const ok = response()
  await handleAndroidRelease(ok, {
    readDoc: async () => ({
      ok: true,
      data: { version: '2.12.0', build: 481, packageName: 'eg.rafeeq.app', apkSha256: 'a'.repeat(64), apkUrl: 'https://example/rafeeq.apk', verifiedAt: new Date().toISOString() }
    })
  }, { fetcher: failing(500) })
  assert.equal(ok.code, 200)
  assert.equal(ok.body.reason, undefined, 'a served release carries no failure reason')
})

test('the failure reason is not a variable the whole module shares', () => {
  assert.doesNotMatch(source, /^let\s+lastFailure\b/m, 'no module-level failure variable: one instance answers several requests')
  assert.match(source, /state\.failure/, 'the reason travels in the per-request state object')
})
