// The fasting reminder reads the same Hijri day the screen prints.
//
// It used to read the provider's number straight off the snapshot while the date line could show another day,
// so at the start of a month the app could name «الأيام البيض» a day early or late, or call a Ramadan day by
// another month. Both now go through dayHijri, and a day no announcement settles is passed on as unsettled so
// the reminder can only say that the month edge is near.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const store = new Map()
globalThis.localStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
}
// The row the app receives from the published month file: 1 Rajab 1448 = 10 December 2026.
store.set('rfq_hijri_egypt', JSON.stringify([
  { hy: 1448, hm: 7, start: '2026-12-10', sourceKind: 'manual', confirmedBy: 'fixture', confirmedAt: '2026-12-09T18:00:00.000Z' },
]))

const { dayHijri } = await import('../src/utils/dailyEvents.js')
const { getFastingReminder } = await import('../src/utils/worshipHelpers.js')

const egypt = { timezone: 'Africa/Cairo', latitude: 30.0444, longitude: 31.2357 }
const at = '2026-12-22T09:00:00Z'

test('the reminder reads Egypt\'s day, not the provider\'s, when the two disagree', () => {
  // The provider answers 12 Rajab for 22 December; Dar al-Ifta's row makes it 13 Rajab.
  const day = dayHijri({ dateKey: '2026-12-22', calendarDay: { dateKey: '2026-12-22', hijri: '12-07-1448' }, snapshot: egypt })
  assert.equal(day.date, '13-7-1448')
  assert.equal(day.resolved, true)
  const fromEgypt = getFastingReminder(day.date, new Date(at), 'Africa/Cairo', { unresolved: !day.resolved })
  const fromProvider = getFastingReminder('12-07-1448', new Date(at), 'Africa/Cairo')
  assert.match(fromEgypt.title, /الأيام البيض \(يوم 13 من الشهر الهجري\)/, `Egypt's day: ${fromEgypt.title}`)
  assert.match(fromProvider.title, /غدًا بداية الأيام البيض/, `provider's day: ${fromProvider.title}`)
})

test('outside Egypt the provider\'s day is the one the reminder reads', () => {
  const day = dayHijri({ dateKey: '2026-12-22', calendarDay: { dateKey: '2026-12-22', hijri: '12-07-1448' }, snapshot: { timezone: 'Europe/London' } })
  assert.equal(day.date, '12-07-1448')
})

test('a day no announcement covers is handed on as unsettled, and the flag does its job', () => {
  // 20 January 2027 is past the last announced month, so the day is an estimate and must not assert an occasion.
  const day = dayHijri({ dateKey: '2027-01-20', calendarDay: { dateKey: '2027-01-20', hijri: '12-08-1448' }, snapshot: egypt })
  assert.equal(day.resolved, false)
  assert.equal(day.estimated, true)
  const midMonth = getFastingReminder(day.date, new Date(at), 'Africa/Cairo', { unresolved: !day.resolved })
  assert.ok(!['ramadan', 'arafah', 'ashura'].includes(midMonth?.kind), `no occasion claimed: ${midMonth?.kind}`)
  // Near a month edge the same flag stops the app naming anything at all.
  const edge = getFastingReminder('29-07-1448', new Date(at), 'Africa/Cairo', { unresolved: true })
  assert.equal(edge.kind, 'boundary')
  const edgeSettled = getFastingReminder('29-07-1448', new Date(at), 'Africa/Cairo', { unresolved: false })
  assert.notEqual(edgeSettled?.kind, 'boundary', 'the same day, announced, is not a boundary')
})

test('both screens hand the reminder the resolved day and its settled flag', () => {
  const worship = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  assert.match(worship, /const todayHijri = prayerToday\?\.dateKey\n    \? dayHijri\(\{ dateKey: prayerToday\.dateKey, calendarDay: prayerToday, snapshot: prayers \}\)/)
  assert.match(worship, /getFastingReminder\(todayHijri\.date, prayerClock, prayers\?\.timezone, \{ unresolved: !todayHijri\.resolved \}\)/)
  assert.doesNotMatch(worship, /getFastingReminder\(prayerToday\?\.hijri/, 'the provider date is not read straight')
  assert.match(home, /getFastingReminder\(todayHijriDay\.date,new Date\(\),pt\.timezone,\{unresolved:!todayHijriDay\.resolved\}\)/)
  assert.doesNotMatch(home, /getFastingReminder\(pt\.hijri/, 'the provider date is not read straight')
})
