import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the block leads with the trip, not with an explanation', () => {
  const s = read('EnrDatedSamples.jsx')
  assert.match(s, /رحلات مسجلة من موقع حجز السكة الحديد، اتقرت <bdi>\{dmyAge\(evidence\.readOn\)\}<\/bdi>\./)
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

test('the explanation lives in the sources fold at the bottom', () => {
  const t = read('Transit.jsx')
  assert.match(t, /<summary className="min-h-11 cursor-pointer font-bold">عن المصدر<\/summary>/)
  assert.match(t, /نتائج بحث مسجلة من موقع حجز السكة الحديد الرسمي، مش جدول دائم ولا سعر حالي ولا تأكيد مقاعد/)
})
