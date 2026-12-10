// One Hijri date across the app, and in Egypt that date is Dar al-Ifta's announcement.
//
// Found on 10 December 2026: Dar al-Ifta announced 1 Rajab 1448 for that day, the provider (Umm al-Qura)
// still had 30 Jumada II, and both the prayer tab and the home header printed the provider's date while the
// announced row sat in the app's own month file. The prayer tab read the provider's number straight off the
// snapshot, and the home header read the cached calendar row — which carries the provider's number too.
//
// So the two screens now resolve the day through one function, and this test pins the disagreement case that
// will come back at the start of every month the two calendars do not share.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The month file the app reads, in the shape it stores it: rows written to the published month document.
const store = new Map()
globalThis.localStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
}
store.set('rfq_hijri_egypt', JSON.stringify([
  { hy: 1448, hm: 7, start: '2026-12-10', sourceKind: 'manual', confirmedBy: 'fixture', confirmedAt: '2026-12-09T18:00:00.000Z' },
]))

const { hijriLineForDay } = await import('../src/utils/dailyEvents.js')

const egypt = { timezone: 'Africa/Cairo', latitude: 30.0444, longitude: 31.2357 }
// What the provider answered for that day, in the app's "DD-MM-YYYY" shape.
const providerDay = { dateKey: '2026-12-10', hijri: '30-06-1448' }

test('the prayer tab prints Egypt\'s announced row when the provider says another day', () => {
  assert.equal(
    hijriLineForDay({ dateKey: '2026-12-10', calendarDay: providerDay, snapshot: egypt }),
    '1 رجب 1448',
  )
})

test('outside Egypt the provider\'s own date stands', () => {
  assert.equal(
    hijriLineForDay({ dateKey: '2026-12-10', calendarDay: providerDay, snapshot: { timezone: 'Europe/London' } }),
    '30 جمادى الآخرة 1448',
  )
})

test('a day no announcement covers keeps a date and says it is an estimate', () => {
  const line = hijriLineForDay({ dateKey: '2027-01-20', calendarDay: { dateKey: '2027-01-20', hijri: '12-08-1448' }, snapshot: egypt })
  assert.match(line, /^\d{1,2} .+ \d{4} \(تقدير\)$/, `estimated line: ${line}`)
})

test('a place with no schedule yet prints nothing, so the caller keeps the device calendar', () => {
  assert.equal(hijriLineForDay({ dateKey: '2026-12-10', calendarDay: null, snapshot: null }), '')
})

test('both screens read the day from the same resolver, not from the provider directly', () => {
  const worship = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  assert.match(worship, /hijriLineForDay\(\{ dateKey: prayerToday\.dateKey, calendarDay: prayerToday, snapshot: prayers \}\)/)
  assert.match(worship, /data-testid="prayer-hijri-date"/)
  assert.doesNotMatch(worship, /hijriApiToWords\(prayerToday\.hijri\)/, 'the provider date is not printed straight')
  assert.match(home, /hijriLineForDay\(\{ dateKey: todayKey, calendarDay: todayCalendarDay, snapshot: pt \}\)/)
  assert.doesNotMatch(home, /\.hijri\|\|\(pt\?\.dateKey===todayKey/, 'the provider date is not preferred')
})
