import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The month list starts empty, so the screen used to say «مفيش شهور محفوظة لحد الآن.» while the read was still in
// flight, and again when the read had failed. Three different situations, one sentence. And the form saves a
// month with a year the screen never showed.
const source = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')

test('the empty month list is only claimed once the read has answered', () => {
  assert.match(source, /loadState === 'ready' && rows\.length === 0/)
  assert.doesNotMatch(source, /\{rows\.length === 0 &&/)
})

test('a read in flight says so', () => {
  assert.match(source, /loadState === 'loading' && <p role="status"[^>]*>جاري تحميل الشهور/)
})

test('a failed read does not read as an empty list', () => {
  assert.match(source, /loadState === 'error' && <p[^>]*>الشهور مش مقروءة من الخادم/)
  assert.match(source, /setLoadState\('error'\)/)
})

test('the month the save will write is named with its year', () => {
  assert.match(source, /هتحفظ شهر \$\{form\.hm\} سنة \$\{form\.hy\}/)
})
