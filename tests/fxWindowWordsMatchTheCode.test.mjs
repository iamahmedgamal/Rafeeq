// The sentence a reader sees and the window the code enforces have to be the same number.
//
// On 19 Dec 2026 the empty rate card said «آخر سعر محفوظ أقدم من 48 ساعة» while GENEH_DISPLAY_MAX_AGE was 96 hours.
// Both looked right on their own, which is exactly why nobody noticed: a reader seeing a 70-hour-old rate was told a
// ceiling the code did not use. The words now come from the constant, and this test fails the moment they drift.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GENEH_DISPLAY_MAX_AGE, GENEH_MAX_AGE, fxWindowWords } from '../src/utils/genehFx.js'

const abroad = readFileSync(new URL('../src/components/Abroad.jsx', import.meta.url), 'utf8')

test('the words are the display window, in hours and in days', () => {
  const words = fxWindowWords()
  assert.equal(words.hours, GENEH_DISPLAY_MAX_AGE / 3600000)
  assert.equal(words.ar, '4 أيام')
  assert.equal(words.en, '4 days')
})

test('the words follow the constant, not a number written beside it', () => {
  assert.equal(fxWindowWords(GENEH_MAX_AGE).ar, '2 أيام')
  assert.equal(fxWindowWords(36 * 3600000).ar, '36 ساعة')
  assert.equal(fxWindowWords(24 * 3600000).ar, 'يوم')
})

test('the empty-rate sentence takes its number from the helper and carries no hardcoded ceiling', () => {
  assert.match(abroad, /أقدم من \{window\}/, 'the sentence must carry the placeholder')
  assert.match(abroad, /fxWindowWords\(\)/, 'the sentence must read the helper')
  assert.doesNotMatch(abroad, /أقدم من 48 ساعة/, 'the hand-written ceiling is gone')
  assert.doesNotMatch(abroad, /أقدم من 96 ساعة/, 'and it was not re-typed at the new value either')
})
