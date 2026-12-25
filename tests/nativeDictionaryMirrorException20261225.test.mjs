// 25 December 2026 (main): the web follows the app's release branch, and a branch is ahead of native main by
// definition. The mirror tests carry a named exception for that gap, and an exception is only safe if it is narrow
// and it dies with its reason. These three cases pin exactly that.
import test from 'node:test'
import assert from 'node:assert/strict'
import { assertMirror } from './helpers/nativeDictionaryMirror.mjs'

const key = 'مواصلات'
const allowed = new Set([key])
const pairs = other => [[key, other], ['أخرى', 'Other']]

test('a named drift passes, and nothing else is excused', () => {
  // The app is on the old line for the named key only: this is the state the exception exists for.
  const drift = assertMirror(assert, pairs('Transport'), { [key]: 'Transit', أخرى: 'Other' }, { valueDriftAllowed: allowed })
  assert.deepEqual(drift.valueDrift, [key])
  // A second key drifting is not covered by the exception.
  assert.throws(
    () => assertMirror(assert, pairs('Transport'), { [key]: 'Transit', أخرى: 'Different' }, { valueDriftAllowed: allowed }),
    /carry different English/)
})

test('the exception fails once the app carries the web English, so it cannot outlive its reason', () => {
  assert.throws(
    () => assertMirror(assert, pairs('Transit'), { [key]: 'Transit', أخرى: 'Other' }, { valueDriftAllowed: allowed }),
    /remove the exception/)
})

test('an exception for a key that left the app entirely also asks to be removed', () => {
  assert.throws(
    () => assertMirror(assert, [], { [key]: 'Transit', أخرى: 'Other' }, { valueDriftAllowed: allowed }),
    /remove the exception/)
})
