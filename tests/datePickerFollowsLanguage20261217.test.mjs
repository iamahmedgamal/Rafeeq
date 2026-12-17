// 17 Dec, English dashboard sweep: the date picker's own chrome stayed Arabic. MONTHS and WEEKDAYS were Arabic
// arrays with no English pair, and the chosen value was formatted with arDate(value) with no lang, so an English
// panel showed «ديسمبر» and «س ح ن ث ر خ ج» above an English form. The picker already took lang for its
// placeholder; these three places ignored it.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('src/components/ui/DatePicker.jsx', 'utf8')

test('the month name comes from the panel language', () => {
  assert.match(src, /const EN_MONTHS = \[[^\]]*'January'[^\]]*'December'[^\]]*\]/, 'no English month array')
  // The header must pick by lang, not index straight into the Arabic array.
  assert.match(src, /const months = lang === 'en' \? EN_MONTHS : MONTHS/, 'the month header does not choose by lang')
  assert.ok(!/MONTHS\[month - 1\]/.test(src), 'the header still reads the Arabic array directly')
})

test('the weekday header comes from the panel language', () => {
  assert.match(src, /const EN_WEEKDAYS = \[[^\]]*\]/, 'no English weekday array')
  assert.match(src, /const weekdays = lang === 'en' \? EN_WEEKDAYS : WEEKDAYS/, 'the weekday header does not choose by lang')
  assert.ok(!/WEEKDAYS\.map/.test(src), 'the header still maps the Arabic array directly')
})

test('the chosen date is formatted in the panel language', () => {
  assert.match(src, /arDate\(value, lang\)/, 'the chosen value is formatted without lang')
  assert.ok(!/arDate\(value\)/.test(src), 'arDate(value) still ignores the panel language')
})
