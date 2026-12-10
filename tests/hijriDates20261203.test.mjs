// Named-month Hijri dates (feature ordered by Ahmed, 2026-12-03):
//   prayers screen formats the Aladhan API's own numbers, home uses Intl
//   Umm al-Qura, widgets already ship named months (PrayerWidgetProvider).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const fmtSrc = readFileSync(new URL('../src/utils/dateFormat.js', import.meta.url), 'utf8')
const worSrc = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
const homeSrc = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const { hijriApiToWords, hijriWords, HIJRI_MONTHS_AR } = await import('../src/utils/dateFormat.js')

test('hijriApiToWords formats the Aladhan DD-MM-YYYY string with Ahmed\'s month names', () => {
  assert.equal(hijriApiToWords('23-06-1448'), '23 جمادى الآخرة 1448')
  assert.equal(hijriApiToWords('01-09-1447'), '1 رمضان 1447')
  assert.equal(hijriApiToWords('01-10-1447'), '1 شوال 1447')
  assert.equal(hijriApiToWords('11-01-1448'), '11 محرم 1448')
  assert.equal(hijriApiToWords('01-09-1448'), '1 رمضان 1448')
})
test('hijriApiToWords passes unparseable input through and never throws', () => {
  assert.equal(hijriApiToWords(''), '')
  assert.equal(hijriApiToWords(null), '')
  assert.equal(hijriApiToWords('1448-06-23'), '1448-06-23')
  assert.equal(hijriApiToWords('99-13-1448'), '99-13-1448')
})
test('month list matches the widget\'s approved spellings in order', () => {
  assert.deepEqual(HIJRI_MONTHS_AR, ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'])
})
test('Intl Umm al-Qura words match the Aladhan API on boundary dates (verified 2026-12-03)', () => {
  assert.equal(hijriWords(new Date(2026, 1, 18, 12)), '1 رمضان 1447')
  assert.equal(hijriWords(new Date(2026, 2, 20, 12)), '1 شوال 1447')
  assert.equal(hijriWords(new Date(2026, 5, 26, 12)), '11 محرم 1448')
  assert.equal(hijriWords(new Date(2027, 1, 8, 12)), '1 رمضان 1448')
  assert.equal(hijriWords(new Date(2026, 11, 3, 12)), '23 جمادى الآخرة 1448')
  assert.ok(!/هـ/.test(hijriWords(new Date())), 'no era suffix in output')
})
test('prayers screen formats the Hijri with named months, Egypt\'s announced row first', () => {
  // 10 Dec 2026: the provider and Dar al-Ifta disagreed on the day, so the screen reads the announced month row
  // through the shared resolver (prayerHijriDateEgypt20261210) and only falls back to the provider's number.
  assert.match(worSrc, /hijriLineForDay\(\{ dateKey: prayerToday\.dateKey, calendarDay: prayerToday, snapshot: prayers \}\)/)
  assert.match(worSrc, /hijriApiToWords\(prayerToday\?\.hijri \|\| ''\)/)
})
test('home header shows named Hijri on the left beside the Gregorian date', () => {
  assert.match(homeSrc, /data-testid="home-hijri-date"/)
  // One calendar: Egypt's announced row for today through the shared resolver, the device only before anything loaded.
  assert.match(homeSrc, /const todayCalendarDay=calendar\?\.find\?\.\(d=>d\?\.dateKey===todayKey\)\|\|\(pt\?\.dateKey===todayKey\?pt:null\)/)
  assert.match(homeSrc, /hijriLineForDay\(\{ dateKey: todayKey, calendarDay: todayCalendarDay, snapshot: pt \}\)/)
  assert.match(homeSrc, /hijriHomeLabel\(hijriWords\(new Date\(\),homeZone\),false\)/)
  assert.doesNotMatch(homeSrc, /pt\?\.dateKey===todayKey&&pt\.hijri\?hijriApiToWords/)
})
test('home header dates follow the prayer location, not Cairo', () => {
  assert.match(homeSrc, /const homeZone=pt\?\.timezone\|\|/)
  assert.match(homeSrc, /weekdayAr\(new Date\(\),homeZone\)/)
  // 9 Dec: the header printed «الأربعاء 09/12/2026» while «صلاتك» on the same screen printed «9 ديسمبر 2026», so the
  // header now reads the shared arDate. What this guards is unchanged: the day comes from the prayer city's zone.
  assert.match(homeSrc, /arDate\(todayIso\(new Date\(\),homeZone\)\)/)
  assert.doesNotMatch(homeSrc, /weekdayAr\(\)|todayIso\(new Date\(\)\)|hijriWords\(\)/)
})
test('conversion stays on Aladhan numbers + Intl Umm al-Qura, no new libraries', () => {
  assert.match(fmtSrc, /islamic-umalqura/)
  assert.doesNotMatch(fmtSrc + worSrc + homeSrc, /hijri-converter|hijrah|ummalqura\.js|moment-hijri/)
})
