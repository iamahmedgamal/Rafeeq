import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The month list starts empty, so the screen used to say «مفيش شهور محفوظة لحد الآن.» while the read was still in
// flight, and again when the read had failed. Three different situations, one sentence. And the form saves a
// month with a year the screen never showed.
const source = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')

test('the empty month list is only claimed once the read has answered', () => {
  // The card hands its state to CardState, and 'ready' with no rows is the only path that draws the empty line.
  assert.match(source, /<CardState\s*\n\s*state=\{loadState\}\s*\n\s*empty=\{rows\.length === 0\}/)
  assert.doesNotMatch(source, /\{rows\.length === 0 &&/)
})

test('a read in flight says so', () => {
  assert.match(source, /loadState === 'loading' \? 'جاري تحميل الشهور من الخادم…'/)
})

test('a failed read does not read as an empty list', () => {
  assert.match(source, /loadState === 'error' \? 'الشهور مش مقروءة من الخادم/)
  assert.match(source, /setLoadState\('error'\)/)
})

test('the month the save will write is named with its year', () => {
  assert.match(source, /هتحفظ شهر \$\{form\.hm\} سنة \$\{form\.hy\}/)
})
