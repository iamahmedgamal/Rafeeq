import test from 'node:test'
import assert from 'node:assert/strict'
import { upcomingPrayerDays } from '../src/utils/prayerCalendar.js'
import { buildDailyEvents } from '../src/utils/dailyEvents.js'

const TZ = 'Africa/Cairo'
const NOW = new Date('2026-12-06T06:00:00Z')

// A month of prayer days, the way the cache carries them.
const month = Array.from({ length: 40 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 6 + i, 12))
  return {
    dateKey: d.toISOString().slice(0, 10),
    timezone: TZ,
    timings: { Fajr: '05:10', Dhuhr: '11:55', Asr: '15:05', Maghrib: '16:58', Isha: '18:20' },
    hijri: `${((i % 29) + 1)}-06-1448`
  }
})

test('the screens still get a week by default', () => {
  assert.equal(upcomingPrayerDays(month, NOW).length, 7)
})

test('the notification scheduler can ask for a month', () => {
  const days = upcomingPrayerDays(month, NOW, 30)
  assert.equal(days.length, 30)
  // ordered, no gaps, nothing already past
  assert.deepEqual(days.map(d => d.dateKey), [...days.map(d => d.dateKey)].sort())
  assert.equal(days[0].dateKey, '2026-12-06')
  assert.equal(days[29].dateKey, '2027-01-04')
})

test('a month of alerts stays well inside the pending-alarm ceiling', () => {
  const days = upcomingPrayerDays(month, NOW, 30)
  const { events } = buildDailyEvents({ days, calendar: month, snapshot: { timezone: TZ, isEgypt: false }, templates: [
    { prayerAnchor: 'Fajr', title: 'أ', body: 'ب' },
    { prayerAnchor: 'Maghrib', title: 'ج', body: 'د' }
  ], now: NOW })
  const prayers = days.length * 5
  const total = prayers + events.length
  // Android allows about 500 pending alarms per app; the app also holds the weekly templates (~40).
  assert.ok(total + 40 <= 500, `planned ${total} alarms`)
  // adhkar twice a day at most, fasting at most once a day
  assert.ok(events.length <= days.length * 3)
})
