import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A seat count from the railway is a count for the segment between the two stations that were asked about,
// not for the whole train. Printed as a bare number it reads as the train's seats, which is the misleading
// version of the same number. So the number carries its meaning in the same breath, and a class with no
// usable count says so in words rather than a zero or a dash.
const src = readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
const ok = src.slice(src.indexOf('data-testid="enr-seat-ok"'), src.indexOf('data-testid="enr-seat-nationality"'))

test('a count is printed as the count for the segment the person is travelling, not as a bare number', () => {
  assert.match(ok, /مقعد على الجزء اللي انت مسافر فيه/, 'the row says what the number is for')
  assert.doesNotMatch(ok, /\{trEn\('مقعد', lang\)\}/, 'no bare «مقعد» unit anywhere in the rows')
})

test('the line under the rows names both stations, the day searched and the minute of the read', () => {
  assert.match(ok, /data-testid="enr-seat-attribution"/)
  assert.match(ok, /\{fromName\}/)
  assert.match(ok, /\{toName\}/)
  assert.match(ok, /isoToDmy\(date\)/, 'the day that was searched, in d/m/yyyy')
  assert.match(ok, /clockCairo\(result\.readAt\)/, 'the minute of the read')
  assert.match(ok, /الجزء اللي انت مسافر فيه/)
})

test('a class with no usable count says so in words, and sold out stays reserved for a returned zero', () => {
  assert.match(ok, /عدد المقاعد مش معروف/, 'unknown is said in words')
  assert.match(ok, /Number\.isSafeInteger\(row\.seats\)/, 'a count is checked before it is printed')
  assert.match(ok, /row\.seats === 0/, 'sold out only on a zero')
  assert.doesNotMatch(ok, /['"]—['"]/, 'no dash stands in for a count')
  assert.doesNotMatch(ok, /row\.seats \?\? 0/, 'a missing count is never turned into a zero')
})
