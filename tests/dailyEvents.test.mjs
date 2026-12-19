import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDailyEvents, fastingNotice, hijriForDay, nextDateKey, adhkarNotice } from '../src/utils/dailyEvents.js'
import { prayerInstant } from '../src/utils/prayerCalendar.js'

const TZ = 'Africa/Cairo'
// A moment well before the notification hour, so nothing is filtered as "already past".
const EARLY = new Date('2026-12-05T20:00:00Z')
const night = (over = {}) => fastingNotice({ dateKey: '2026-12-06', tomorrowKey: '2026-12-07', tomorrowHijri: '20-06-1448', settled: true, timezone: TZ, now: EARLY, ...over })

test('date arithmetic rolls the month and the year', () => {
  assert.equal(nextDateKey('2026-12-31'), '2027-01-01')
  assert.equal(nextDateKey('2026-02-28'), '2026-03-01')
  assert.equal(nextDateKey(''), '')
})

test('an ordinary night says nothing', () => {
  // Tuesday 8 Dec 2026: not a white day, not a Monday or Thursday.
  // Monday 7 Dec 2026 evening, about Tuesday 8 Dec: the pair has to be consecutive, or the weekday
  // the rule reads belongs to a different day than the one the notice is about.
  assert.equal(night({ dateKey: '2026-12-07', tomorrowKey: '2026-12-08', tomorrowHijri: '21-06-1448' }), null)
  // Sunday 6 Dec 2026: tomorrow is Sunday, nothing to fast.
  // Saturday 5 Dec 2026 evening, about Sunday 6 Dec: nothing to fast on a Sunday.
  assert.equal(night({ dateKey: '2026-12-05', tomorrowKey: '2026-12-06', tomorrowHijri: '19-06-1448' }), null)
})

test('the evening before Monday and Thursday carries the fast', () => {
  const mon = night({ tomorrowKey: '2026-12-07', tomorrowHijri: '20-06-1448' })
  assert.equal(mon.kind, 'sunnah')
  assert.match(mon.title, /الاثنين/)
  const thu = fastingNotice({ dateKey: '2026-12-09', tomorrowKey: '2026-12-10', tomorrowHijri: '23-06-1448', settled: true, timezone: TZ, now: EARLY })
  assert.equal(thu.kind, 'sunnah')
  assert.match(thu.title, /الخميس/)
})

test('white days, Arafah and Ashura are announced once, on the night before', () => {
  const white = night({ tomorrowHijri: '13-07-1448' })
  assert.equal(white.kind, 'white')
  assert.match(white.title, /13/)
  assert.equal(night({ tomorrowHijri: '9-12-1448' }).kind, 'arafah')
  assert.equal(night({ tomorrowHijri: '10-01-1448' }).kind, 'ashura')
  // The 12th is the night before the white days themselves: tomorrow night's reminder covers it.
  assert.equal(night({ tomorrowHijri: '12-07-1448' }), null)
})

test('Eid never carries a fast, and Ramadan is announced only on its first night', () => {
  assert.equal(night({ tomorrowHijri: '1-10-1448' }), null)
  assert.equal(night({ tomorrowHijri: '2-10-1448' }), null)
  assert.equal(night({ tomorrowHijri: '10-12-1448' }), null)
  assert.equal(night({ tomorrowHijri: '11-12-1448' }), null)
  assert.equal(night({ tomorrowHijri: '2-09-1448' }), null)
  assert.equal(night({ tomorrowHijri: '20-09-1448' }), null)
  assert.equal(night({ tomorrowHijri: '1-09-1448' }).kind, 'ramadan')
})

test('a day Egypt has not settled is never spoken about', () => {
  assert.equal(night({ tomorrowHijri: '1-09-1448', settled: false }), null)
  assert.equal(night({ tomorrowHijri: '13-07-1448', settled: false }), null)
})

test('the fasting notice is not scheduled for a time that has already passed', () => {
  const late = new Date('2026-12-06T20:00:00Z') // 22:00 in Cairo, past 21:00
  assert.equal(night({ now: late }), null)
})

test('hijriForDay refuses an unsettled Egyptian day and reads the provider elsewhere', () => {
  const egypt = hijriForDay('2026-12-06', { egypt: true })
  assert.equal(typeof egypt.resolved, 'boolean')
  if (egypt.resolved) assert.match(egypt.date, /^\d{1,2}-\d{1,2}-\d{4}$/)
  assert.deepEqual(hijriForDay('2026-12-06', { calendarDay: { hijri: '25-06-1448' }, egypt: false }), { date: '25-06-1448', resolved: true })
  assert.deepEqual(hijriForDay('2026-12-06', { calendarDay: {}, egypt: false }), { date: '', resolved: false })
})

test('the adhkar wait for the prayer and never land on the same instant as the adhan', () => {
  const tpl = { title: 'أذكار الصباح', body: '…', prayerAnchor: 'Fajr', targetTab: 'worship' }
  const morning = adhkarNotice({ dateKey: '2026-12-06', anchor: 'Fajr', timings: { Fajr: '05:10' }, timezone: TZ, template: tpl, now: EARLY })
  assert.equal(morning.at.getTime() - prayerInstant('2026-12-06', '05:10', TZ).getTime(), 20 * 60000)
  const evening = adhkarNotice({ dateKey: '2026-12-06', anchor: 'Maghrib', timings: { Maghrib: '16:58' }, timezone: TZ, template: { ...tpl, prayerAnchor: 'Maghrib' }, now: EARLY })
  assert.equal(evening.at.getTime() - prayerInstant('2026-12-06', '16:58', TZ).getTime(), 15 * 60000)
})

test('buildDailyEvents turns a week of prayer times into the events that are real', () => {
  const days = [
    { dateKey: '2026-12-06', timezone: TZ, timings: { Fajr: '05:10', Maghrib: '16:58' }, hijri: '25-06-1448' },
    { dateKey: '2026-12-07', timezone: TZ, timings: { Fajr: '05:11', Maghrib: '16:58' }, hijri: '26-06-1448' }
  ]
  const calendar = [...days, { dateKey: '2026-12-08', timezone: TZ, timings: { Fajr: '05:11', Maghrib: '16:58' }, hijri: '27-06-1448' }]
  const templates = [
    { id: 'adhkar_morning', prayerAnchor: 'Fajr', title: 'أذكار الصباح', body: 'ب', targetTab: 'worship' },
    { id: 'adhkar_evening', prayerAnchor: 'Maghrib', title: 'أذكار المساء', body: 'ب', targetTab: 'worship' }
  ]
  const { events, usable } = buildDailyEvents({ days, calendar, snapshot: { timezone: TZ, isEgypt: false }, templates, now: EARLY })
  assert.equal(usable, true)
  assert.deepEqual(events.map(e => `${e.dayIndex}:${e.slot}`), ['0:adhkarMorning', '0:adhkarEvening', '0:fasting', '1:adhkarMorning', '1:adhkarEvening'])
  // Monday 7 Dec is a fast day, so Sunday night (dayIndex 0) also carries the fasting notice.
  assert.ok(events.some(e => e.slot === 'fasting' && e.dayIndex === 0))
  for (const e of events) {
    assert.ok(e.at instanceof Date && e.at.getTime() > EARLY.getTime())
    assert.ok(e.title && e.title.length > 0)
  }
})

test('without a readable Hijri date the builder says so instead of guessing', () => {
  const days = [{ dateKey: '2026-12-06', timezone: TZ, timings: { Fajr: '05:10', Maghrib: '16:58' } }]
  const { events, usable } = buildDailyEvents({ days, calendar: days, snapshot: { timezone: TZ, isEgypt: false }, templates: [], now: EARLY })
  assert.equal(usable, false)
  assert.deepEqual(events, [])
})
