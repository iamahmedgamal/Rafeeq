// ?refresh=1 on /api/account?action=android_release (24 Dec 2026).
//
// The stored copy answers for a day and refreshes behind the response. On an update day that is a day of devices not being
// told, and the background refresh is best effort: if the platform ends the request, the copy stays. A release published
// tonight sat behind a copy written ten hours earlier, so the endpoint got one explicit way to look again - honoured only
// when the copy is older than ten minutes, so the endpoint cannot be used to hammer GitHub.
import test from 'node:test'
import assert from 'node:assert/strict'
import { handleAndroidRelease, REFRESH_MIN_MS } from '../server/_androidRelease.js'

const fakeRes = () => {
  const out = { code: 0, body: null, headers: {} }
  return { setHeader: (k, v) => { out.headers[k] = v }, status: c => { out.code = c; return { json: b => { out.body = b; return out } } }, out }
}
const stored = ageMs => ({ version: '2.11.1', build: 458, apkUrl: 'https://example.com/a.apk', apkSha256: 'a'.repeat(64), verifiedAt: new Date(Date.now() - ageMs).toISOString() })

// The receipt the endpoint accepts: a signed website release, newer than what is stored.
const receipt = () => ({
  version: '2.12.0',
  build: 481,
  packageName: 'eg.rafeeq.app',
  signer: '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73',
  apkSha256: '232695cc63904a7b94666201c0e934e419fb8dcea776d109e5918c1c603c7872',
  size: 12345,
})
const fetcher = () => {
  let calls = 0
  const fn = async url => {
    calls += 1
    // The asset manifest is read first; the release endpoints are never needed when it answers.
    if (String(url).includes('android-release.json')) return { ok: true, json: async () => receipt() }
    return { ok: false, status: 404, json: async () => ({}) }
  }
  fn.calls = () => calls
  return fn
}

test('a copy older than the window is looked up again, written, and served fresh', async () => {
  const res = fakeRes()
  const written = []
  const fetchImpl = fetcher()
  await handleAndroidRelease(res, { readDoc: async () => ({ ok: true, data: stored(REFRESH_MIN_MS + 60e3) }), writeDoc: async (path, doc) => { written.push([path, doc]) } }, { fetcher: fetchImpl, force: true })
  assert.equal(res.out.code, 200)
  assert.equal(res.out.body.build, 481, 'the caller asked to look again and the published release is 481')
  assert.equal(res.out.body.stale, undefined, 'a fresh answer is not labelled stale')
  assert.equal(written.length, 1, 'the new release is written to the same document the endpoint always writes')
  assert.equal(written[0][0], 'settings/androidRelease')
  assert.equal(written[0][1].build, 481)
})

test('a copy inside the window answers from the store even when the caller asks to refresh', async () => {
  const res = fakeRes()
  const fetchImpl = fetcher()
  await handleAndroidRelease(res, { readDoc: async () => ({ ok: true, data: stored(60e3) }), writeDoc: async () => {} }, { fetcher: fetchImpl, force: true })
  assert.equal(res.out.body.build, 458, 'ten minutes has not passed, so the stored copy answers')
  assert.equal(res.out.body.stale, true, 'and it says the answer is the stored copy')
  // The refresh behind the answer is the endpoint's normal behaviour, not this flag: it never delays the reply.
  assert.ok(fetchImpl.calls() <= 1, 'the lookup is at most the usual background one')
})

test('without the flag a copy older than the window still answers from the store', async () => {
  const res = fakeRes()
  const fetchImpl = fetcher()
  await handleAndroidRelease(res, { readDoc: async () => ({ ok: true, data: stored(REFRESH_MIN_MS + 60e3) }), writeDoc: async () => {} }, { fetcher: fetchImpl })
  assert.equal(res.out.body.build, 458, 'no flag, no synchronous lookup: the stored copy answers')
  assert.equal(res.out.body.stale, true)
})
