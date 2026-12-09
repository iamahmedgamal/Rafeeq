// Google sign-in failures, per Ahmed's message of 2026-12-09.
// The old mapping answered a blocked popup, a dropped connection, an unconfigured build and a
// changed mind with the same «تعذر تسجيل الدخول بجوجل. حاول مرة أخرى.» — and answered a closed
// popup with nothing at all, so the sheet looked like the tap did nothing. Each cause now has its
// own sentence, so the user knows whether to retry, allow something, or stop. The error code never
// reaches the screen: it is an identifier nobody can act on, so it goes to the console instead.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  googleErrorText,
  googleErrorDetail,
  logGoogleSignInFailure,
  googleErrorCause,
  GOOGLE_SIGN_IN_FALLBACK,
  GOOGLE_SIGN_IN_CAUSES,
} from '../src/utils/googleAuthMessages.js'

const err = code => Object.assign(new Error(code), { code })

const KNOWN = [
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/popup-blocked',
  'auth/unauthorized-domain',
  'auth/operation-not-supported-in-this-environment',
  'auth/network-request-failed',
  'auth/native-sign-in-unavailable',
  'auth/missing-id-token',
]

test('every failure cause says something, and a closed popup is not silence', () => {
  for (const code of KNOWN) {
    const text = googleErrorText(err(code))
    assert.ok(typeof text === 'string' && text.trim().length > 10, `${code} said nothing`)
    assert.notEqual(text, GOOGLE_SIGN_IN_FALLBACK, `${code} fell through to the generic line`)
  }
  // the two that used to be indistinguishable from each other, or from nothing at all
  assert.notEqual(googleErrorText(err('auth/popup-blocked')), googleErrorText(err('auth/popup-closed-by-user')))
  assert.notEqual(googleErrorText(err('auth/popup-closed-by-user')), '')
})

test('the sentences are distinct, so the screen never says the same thing for two causes', () => {
  const texts = KNOWN.map(code => googleErrorText(err(code)))
  assert.equal(new Set(texts).size, texts.length)
  const causes = KNOWN.map(code => googleErrorCause(err(code)))
  assert.equal(new Set(causes).size, causes.length)
  assert.ok(!causes.includes('unknown'))
})

test('an unknown or codeless failure still gets a next step, not a shrug', () => {
  const text = googleErrorText(err('auth/internal-error'))
  assert.equal(text, GOOGLE_SIGN_IN_FALLBACK)
  assert.ok(/اقفل التطبيق وافتحه/.test(text))
  assert.equal(googleErrorText(new Error('boom')), GOOGLE_SIGN_IN_FALLBACK)
  assert.equal(googleErrorText(undefined), GOOGLE_SIGN_IN_FALLBACK)
})

test('the code is logged for whoever debugs it, and never becomes the message', () => {
  assert.equal(googleErrorDetail(err('auth/popup-blocked')), 'auth/popup-blocked')
  const said = []
  const real = console.warn
  console.warn = (...a) => said.push(a.join(' '))
  try { logGoogleSignInFailure(err('auth/popup-blocked')) } finally { console.warn = real }
  assert.equal(said.length, 1, 'a failed sign-in has to leave a trace somewhere')
  assert.ok(said[0].includes('auth/popup-blocked'), 'the log does not name the code')
  assert.ok(said[0].includes('popup-blocked'), 'the log does not name the cause')
  // nothing a user reads may contain the identifier
  for (const code of KNOWN) assert.ok(!googleErrorText(err(code)).includes('auth/'), code + ' leaks its code into the message')
  assert.equal(googleErrorDetail(new Error('boom')), 'no-code')
  // the native plugin reports a bad fingerprint as an ApiException with status 10
  const native = Object.assign(new Error('ApiException: 10: DEVELOPER_ERROR'), {})
  assert.equal(googleErrorCause(native), 'developer-error')
  assert.equal(googleErrorDetail(native), 'developer-error')
  // and the message for it tells the user something they can do, not to go read a README
  assert.ok(!/README/.test(googleErrorText(native)))
})

test('the causes are ordered so a specific code is never shadowed by a general one', () => {
  // cancelled-popup-request also matches /cancel/, so it has to be decided before anything looser
  const order = GOOGLE_SIGN_IN_CAUSES.map(c => c.cause)
  assert.ok(order.indexOf('cancelled-popup-request') < order.indexOf('popup-closed-by-user'))
  assert.ok(order.indexOf('popup-blocked') < order.indexOf('environment-unsupported'))
})

test('neither screen puts an error code in front of the user', () => {
  const first = fs.readFileSync(new URL('../src/components/FirstRunPermissions.jsx', import.meta.url), 'utf8')
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  for (const src of [first, app]) {
    assert.ok(src.includes('logGoogleSignInFailure(e)'), 'a failed sign-in leaves no trace')
    assert.ok(!/googleErrorDetail\(e\)/.test(src), 'the screen renders the code helper')
    assert.ok(!/acctCode|aerrCode|googleErrorDetailLine/.test(src), 'a code line survived on the screen')
  }
  // the alert is still the thing the sheet scrolls to, so the sentence is never below the fold
  assert.ok(first.includes('ref={acctErrRef} role="alert"'), 'the ref must be on the alert itself')
  assert.ok(first.includes("scrollIntoView({ block: 'nearest' })"))
})
