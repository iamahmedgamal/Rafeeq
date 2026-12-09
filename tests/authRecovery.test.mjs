import test from 'node:test'
import assert from 'node:assert/strict'
import { googleErrorText } from '../src/utils/googleAuthMessages.js'
import { readFileSync } from 'node:fs'
import {
  LINK_REFUSED_CODES, shouldSignInAfterLinkError, isNativeSignInUnavailable,
} from '../src/utils/authRecovery.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

test('every code that says "this Google account already exists" signs in instead of failing', () => {
  for (const code of LINK_REFUSED_CODES) assert.equal(shouldSignInAfterLinkError(code), true, code)
})

test('a link failure that means something else is still a failure', () => {
  for (const code of ['auth/popup-closed-by-user', 'auth/network-request-failed', 'auth/internal-error', '', null, undefined]) {
    assert.equal(shouldSignInAfterLinkError(code), false, String(code))
  }
})

test('a build with no native plugin is recognised as that, not as a network problem', () => {
  assert.equal(isNativeSignInUnavailable({ message: 'Unable to resolve module @capacitor-firebase/authentication' }), true)
  assert.equal(isNativeSignInUnavailable({ message: 'Plugin FirebaseAuthentication does not have web implementation' }), true)
  assert.equal(isNativeSignInUnavailable({ message: '"FirebaseAuthentication" plugin is not implemented on android' }), true)
  assert.equal(isNativeSignInUnavailable({ code: 'auth/network-request-failed', message: 'A network error' }), false)
  assert.equal(isNativeSignInUnavailable(null), false)
})

test('sign-in uses the recovery rule and says the truth when the plugin is missing', () => {
  const auth = read('../src/utils/googleAuth.js')
  assert.ok(auth.includes("from './authRecovery'"), 'googleAuth must use the shared decision')
  assert.ok(auth.includes('shouldSignInAfterLinkError(e?.code)'), 'a refused link must fall through to sign-in')
  assert.ok(auth.includes('isNativeSignInUnavailable(error)'), 'a missing plugin must be named as such')
  assert.ok(auth.includes("code:'auth/native-sign-in-unavailable'"), 'the missing plugin must carry its own code')
  // The sentence moved into the messages module when each cause got its own words; the test
  // follows the sentence to where it lives now and checks the text the user actually gets.
  assert.ok(googleErrorText(Object.assign(new Error('x'), { code: 'auth/native-sign-in-unavailable' })).includes('الدخول بجوجل مش متفعّل في النسخة دي'), 'the user must be told to update the app, not to retry')
})
