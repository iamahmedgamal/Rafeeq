// 28 Dec 2026: the Play paths fell back to the Firebase service account, silently.
//
// `process.env.PLAY_SERVICE_ACCOUNT_JSON ? JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON) : sa` in both the purchase
// verification and the ack-retry cron. The fallback is only correct if somebody granted the Firebase account a Play
// Console role, which is not how that account was created. When it is not, Google refuses the token, and the person who
// has already paid in Play gets nothing while the screen says "unavailable" - a permission error standing in for a
// configuration fact nobody named.
//
// These tests read the file, because the behaviour they guard is what the code does when a variable is absent, and that
// is decided in the source, not in a runtime this suite can reach.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')

test('no Play path falls back to the Firebase account', () => {
  assert.doesNotMatch(source, /PLAY_SERVICE_ACCOUNT_JSON \? JSON\.parse\(process\.env\.PLAY_SERVICE_ACCOUNT_JSON\) : sa/)
  assert.equal((source.match(/= playServiceAccountOrRefuse\(res\)/g) || []).length, 2, 'both Play paths use the refusal')
})

test('the refusal names the variable and its own code', () => {
  assert.match(source, /const PLAY_SA_ENV = 'PLAY_SERVICE_ACCOUNT_JSON'/)
  assert.match(source, /code: 'not_configured'/)
  assert.match(source, /envVar: PLAY_SA_ENV/)
})

test('a key that parses but is not a service account is refused too', () => {
  // A JSON blob without client_email/private_key would reach getGoogleAccessToken and fail later, as a Google error.
  assert.match(source, /typeof parsed\.client_email === 'string'/)
  assert.match(source, /typeof parsed\.private_key === 'string'/)
})

test('the purchase path returns before it calls Google when the key is missing', () => {
  const verify = source.slice(source.indexOf("if (action === 'play_verify')"))
  const refusal = verify.indexOf('playServiceAccountOrRefuse(res)')
  const tokenCall = verify.indexOf('getGoogleAccessToken(playSa')
  assert.ok(refusal > -1 && tokenCall > refusal, 'the refusal comes before any Google call')
  assert.match(verify.slice(refusal, refusal + 120), /if \(!playSa\) return/)
})
