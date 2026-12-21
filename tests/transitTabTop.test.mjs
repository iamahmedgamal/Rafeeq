import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the block leads with the trip, not with an explanation', () => {
  const s = read('EnrDatedSamples.jsx')
  // The same sentence, now routed through ts() so the English build can read it: the words and the order are what
  // this test is about, not the call around them.
  assert.match(s, /ts\("رحلات مسجلة من موقع حجز السكة الحديد، اتقرت"\)\}\{" "\}<bdi>\{dmyAge\(evidence\.readOn\)\}<\/bdi>\./)
  assert.equal(s.includes('دي نتائج بحث مسجلة، مش جدول دائم'), false, 'the explanation moved off the top of the block')
  assert.equal(s.includes('rounded-2xl border border-amber-300/70'), false, 'the amber box is gone')
})

test('the booking line sits under the list, not above it', () => {
  const s = read('EnrDatedSamples.jsx')
  const rows = s.indexOf('rows.slice(0,visible).map(')
  const link = s.indexOf('<a href={BOOKING_URL}')
  assert.ok(rows > -1 && link > rows, 'the one booking link comes after the trips')
  assert.match(s, /مفيش جدول حالي هنا\. <a href=\{BOOKING_URL\}/)
})

test('the explanation left the screen and lives on the sources page', () => {
  const t = read('Transit.jsx')
  assert.doesNotMatch(t, /عن المصدر/, 'no source fold is printed on the screen')
  const list = fs.readFileSync(new URL('../src/utils/transitSourceList.js', import.meta.url), 'utf8')
  assert.match(list, /نتائج بحث مسجلة، مش جدول دائم ولا سعر حالي ولا تأكيد مقاعد/, 'the limits moved to the rail row')
})
