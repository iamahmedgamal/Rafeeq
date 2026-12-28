import test from 'node:test'
import assert from 'node:assert/strict'
import { playReleases, PLAY_RELEASES_ENV } from '../server/_playReleases.js'

// 28 Dec 2026, main: the Firebase fallback produced a false "forbidden" - an account that cannot hold Play Console
// access always answers 401/403, so the screen blamed permissions while the real cause was no Play credential at all.
// "نفس نوع العيب اللي إحنا بنقفله النهاردة: forbidden كذّاب."
test('no Play credential says which variable is missing, not "forbidden"', async () => {
  let called = false
  const fetcher = async () => { called = true; return { status: 200, ok: true, json: async () => ({}) } }
  await assert.rejects(
    () => playReleases({ env: {}, fetcher, accessToken: async () => 'tok' }),
    error => {
      assert.equal(error.code, 'not_configured', 'a missing credential is not a permission problem')
      assert.equal(error.envVar, PLAY_RELEASES_ENV, 'the variable that is missing is named')
      return true
    }
  )
  assert.equal(called, false, 'no request is made without a credential to make it with')
})

test('the Firebase account is never used as a fallback', async () => {
  // A Firebase service account cannot be granted Play Console access, so trying it can only produce a false refusal.
  const source = await import('node:fs').then(fs => fs.readFileSync(new URL('../server/_playReleases.js', import.meta.url), 'utf8'))
  assert.doesNotMatch(source, /getServiceAccount/, 'the fallback is back')
})

test('a configured credential answers as the Play identity', async () => {
  const env = { PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'a@b.iam.gserviceaccount.com', private_key: 'k' }) }
  const calls = []
  const fetcher = async (url, options) => {
    calls.push((options?.method || 'GET') + ' ' + url.replace('https://androidpublisher.googleapis.com/androidpublisher/v3/applications/', ''))
    if (url.endsWith('/edits')) return { status: 200, ok: true, json: async () => ({ id: 'e1' }) }
    if (url.includes('/tracks')) return { status: 200, ok: true, json: async () => ({ tracks: [{ track: 'production', releases: [{ versionCodes: ['549'], status: 'completed' }] }] }) }
    return { status: 204, ok: true, json: async () => ({}) }
  }
  const out = await playReleases({ env, fetcher, accessToken: async () => 'tok' })
  assert.equal(out.identity, 'play')
  assert.equal(out.releases.length, 1)
  assert.deepEqual(calls, ['POST eg.rafeeq.app/edits', 'GET eg.rafeeq.app/edits/e1/tracks', 'DELETE eg.rafeeq.app/edits/e1'], 'the edit is opened, read and dropped')
})
