// What the radar screen says after a scan. The scan stages at most a fixed number of results, so a message that
// reports only what went in reads as if the source had nothing else, and a message that says «اعتماد» claims a
// decision nobody took.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/AdminRadar.jsx', import.meta.url), 'utf8')

test('the staging cap is named in one place and used by the loop', () => {
  assert.match(panel, /const RADAR_STAGE_CAP = 8/)
  assert.match(panel, /items\.slice\(0, RADAR_STAGE_CAP\)/)
  assert.ok(!panel.includes('items.slice(0, 8)'), 'the cap must not be a bare number in the loop')
})

test('staging reports what it found, what it added and what it left out', () => {
  assert.match(panel, /return \{ added, duplicates, unconfirmed, found: items\.length, cap: RADAR_STAGE_CAP, leftOut: Math\.max\(0, items\.length - RADAR_STAGE_CAP\) \}/)
})

test('a scan that found results names the source count and the ones left out', () => {
  assert.ok(panel.includes("at('الفحص رجّع {found} نتيجة") && panel.includes('{found:items.length,added:staged.added'), 'the source count has to be on the line')
  assert.ok(panel.includes("at(' {count} مش مدخلين: الدفعة بتاخد {cap} نتيجة كحد أقصى") && panel.includes('cap:staged.cap'), 'the cap has to be said, not implied')
  assert.ok(panel.includes('كانوا موجودين قبل كده'), 'a duplicate is named as a duplicate')
})

test('a scan that found nothing says so instead of calling it a duplicate', () => {
  assert.ok(panel.includes('الفحص ما رجّعش نتايج في المرة دي'))
  assert.ok(!panel.includes('كلها موجودة مسبقاً'), 'an empty scan is not a page of duplicates')
})

test('the extraction message never claims an approval', () => {
  assert.ok(!panel.includes('والاعتماد!'), 'nothing is approved by an extraction')
  assert.ok(panel.includes('مفيش حاجة اتعمدت ولا اتنشرت، كله مستني مراجعتك'), 'the message says the results are waiting for review')
  assert.ok(panel.includes('المصدر ما رجّعش عناصر مهيكلة'))
})
