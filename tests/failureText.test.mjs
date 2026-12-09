// No English browser text, and no «unknown error», ever reaches a person.
//
// `fetch` throws whatever the browser wrote, which in an Arabic app is a sentence the user cannot act on. These
// are the strings that actually turn up, plus the two cases that must not be swallowed: a message the server
// wrote in Arabic, and a caller that has a more specific line to offer.

import test from 'node:test'
import assert from 'node:assert/strict'
import { failureText, OFFLINE_AR, OFFLINE_EN } from '../src/utils/failureText.js'

const NETWORK_STRINGS = [
  new TypeError('Failed to fetch'),
  new TypeError('Load failed'),
  new TypeError('NetworkError when attempting to fetch resource.'),
  new TypeError('fetch failed'),
  new TypeError('Network request failed'),
  new Error('net::ERR_INTERNET_DISCONNECTED'),
  new Error('The operation timed out'),
  new Error('ECONNRESET')
]

test('a connection failure is one Arabic line that says nothing was saved', () => {
  for (const error of NETWORK_STRINGS) {
    assert.equal(failureText(error), OFFLINE_AR, 'wrong line for: ' + error.message)
    assert.doesNotMatch(failureText(error), /fetch|network|timeout|econn/i, 'no browser wording inside it')
  }
})

test('the same failure in English is the English line, not the browser string', () => {
  assert.equal(failureText(new TypeError('Failed to fetch'), 'en'), OFFLINE_EN)
})

test('a message the server wrote in Arabic is kept as it is', () => {
  const server = new Error('تغيّر سعر الباقة. حدّث الصفحة.')
  assert.equal(failureText(server), 'تغيّر سعر الباقة. حدّث الصفحة.')
})

test('an empty or unknown error is the caller line, never «undefined» or «Unknown error»', () => {
  for (const error of [new Error(''), new Error('undefined'), new Error('null'), new Error('Unknown error'), null, undefined, {}]) {
    const line = failureText(error, 'ar', 'طلب الدفع ما اتسجلش. جرّب تاني.')
    assert.equal(line, 'طلب الدفع ما اتسجلش. جرّب تاني.')
  }
})

test('an English technical string from a library is replaced, not shown', () => {
  assert.equal(failureText(new Error('INTERNAL_ERROR: bad state'), 'ar', 'قرار المراجعة ما اتسجلش. جرّب تاني.'), 'قرار المراجعة ما اتسجلش. جرّب تاني.')
  assert.doesNotMatch(failureText(new Error('INTERNAL_ERROR')), /INTERNAL/)
})

test('with no caller line at all it still says something a person can act on', () => {
  assert.match(failureText(new Error('boom')), /جرّب تاني/)
  assert.match(failureText(new Error('boom'), 'en'), /Try again/)
})
