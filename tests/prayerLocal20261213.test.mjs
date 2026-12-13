// The times on the device, measured against the two tables a person can actually compare with.
//
// 1. Dar al-Ifta's own daily table (the body whose announcement Egypt's mosques follow), read
//    13/12/2026 from https://www.dar-alifta.org/ar/Prayer/GetPrayer?town=<town> — ten towns, three
//    days each. Every prayer, every town, inside one minute; Cairo on 6 December matches on all six.
// 2. The provider's own calendar (api.aladhan.com, method 5) for six cities over the whole of 2026,
//    recorded in docs/PRAYER-LOCAL.md: max one minute on every prayer.
//
// The rest of the file is the behaviour the change is for: a cold phone with no network still shows
// today's times, the country's published table and the high-latitude rule still apply to a computed
// day, and a method this app cannot reproduce is refused instead of approximated.
import test from 'node:test'
import assert from 'node:assert/strict'
import { localTimings, localPrayerDays, localTimeZone, localMethodId } from '../src/utils/prayerLocal.js'
import { PRAYER_METHOD_PARAMS, prayerMethodParams } from '../src/data/prayerMethodParams.js'
import { clockMinutes } from '../src/utils/prayerSolar.js'

const EGYPT = 5
const minutes = value => {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

// Dar al-Ifta, December 2026. The page prints Asr, Maghrib and Isha on a 12-hour clock; they are
// written here on 24 hours like every other time in this app.
const DAR = [
  { town: 'Cairo', lat: 30.0444, lng: 31.2357, days: {
    '2026-12-01': ['05:01', '06:33', '11:44', '14:35', '16:55', '18:17'],
    '2026-12-06': ['05:05', '06:37', '11:46', '14:36', '16:55', '18:17'],
    '2026-12-13': ['05:09', '06:42', '11:49', '14:37', '16:56', '18:19'] } },
  { town: 'Alexandria', lat: 31.2001, lng: 29.9187, days: {
    '2026-12-01': ['05:08', '06:41', '11:49', '14:38', '16:57', '18:20'],
    '2026-12-06': ['05:11', '06:45', '11:51', '14:39', '16:57', '18:21'],
    '2026-12-13': ['05:16', '06:50', '11:54', '14:40', '16:59', '18:23'] } },
  { town: 'Asyut', lat: 27.1783, lng: 31.1859, days: {
    '2026-12-01': ['04:58', '06:27', '11:44', '14:41', '17:01', '18:21'],
    '2026-12-06': ['05:01', '06:31', '11:46', '14:42', '17:01', '18:22'],
    '2026-12-13': ['05:06', '06:36', '11:49', '14:44', '17:03', '18:24'] } },
  { town: 'Aswan', lat: 24.0889, lng: 32.8998, days: {
    '2026-12-01': ['04:47', '06:14', '11:37', '14:40', '17:00', '18:18'],
    '2026-12-06': ['04:50', '06:17', '11:39', '14:41', '17:01', '18:19'],
    '2026-12-13': ['04:54', '06:22', '11:42', '14:43', '17:03', '18:21'] } },
  { town: 'Luxor', lat: 25.6872, lng: 32.6396, days: {
    '2026-12-01': ['04:51', '06:19', '11:38', '14:38', '16:58', '18:17'],
    '2026-12-06': ['04:54', '06:22', '11:40', '14:39', '16:59', '18:18'],
    '2026-12-13': ['04:58', '06:27', '11:44', '14:41', '17:00', '18:20'] } },
  { town: 'Sohag', lat: 26.5591, lng: 31.6948, days: {
    '2026-12-01': ['04:55', '06:24', '11:42', '14:40', '17:00', '18:20'],
    '2026-12-06': ['04:59', '06:28', '11:44', '14:41', '17:01', '18:20'],
    '2026-12-13': ['05:03', '06:32', '11:47', '14:43', '17:02', '18:22'] } },
  { town: 'Matrouh', lat: 31.3543, lng: 27.2373, days: {
    '2026-12-01': ['05:19', '06:52', '12:00', '14:49', '17:08', '18:31'],
    '2026-12-06': ['05:23', '06:56', '12:02', '14:49', '17:08', '18:32'],
    '2026-12-13': ['05:27', '07:01', '12:05', '14:51', '17:09', '18:33'] } },
  { town: 'Sallum', lat: 31.5516, lng: 25.1542, days: {
    '2026-12-01': ['05:28', '07:01', '12:08', '14:57', '17:16', '18:39'],
    '2026-12-06': ['05:31', '07:05', '12:10', '14:57', '17:16', '18:40'],
    '2026-12-13': ['05:36', '07:10', '12:13', '14:59', '17:17', '18:41'] } },
  { town: 'Port Said', lat: 31.2653, lng: 32.3019, days: {
    '2026-12-01': ['04:59', '06:32', '11:40', '14:29', '16:48', '18:11'],
    '2026-12-06': ['05:02', '06:35', '11:42', '14:29', '16:48', '18:11'],
    '2026-12-13': ['05:07', '06:41', '11:45', '14:31', '16:49', '18:13'] } },
  { town: 'Sharm El Sheikh', lat: 27.8644, lng: 34.2954, days: {
    '2026-12-01': ['04:47', '06:16', '11:32', '14:28', '16:47', '18:07'],
    '2026-12-06': ['04:50', '06:20', '11:34', '14:28', '16:47', '18:08'],
    '2026-12-13': ['04:54', '06:25', '11:37', '14:30', '16:49', '18:10'] } },
]
const KEYS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']

test('Egypt on the device lands on Dar al-Ifta\'s own published table', () => {
  let worst = 0
  for (const town of DAR) {
    for (const [dateKey, published] of Object.entries(town.days)) {
      const timings = localTimings({ dateKey, latitude: town.lat, longitude: town.lng, timezone: 'Africa/Cairo', method: EGYPT })
      KEYS.forEach((key, index) => {
        const got = minutes(timings[key])
        const want = minutes(published[index])
        assert.ok(got !== null, `${town.town} ${dateKey} ${key} must be a time`)
        const gap = Math.abs(got - want)
        worst = Math.max(worst, gap)
        assert.ok(gap <= 1, `${town.town} ${dateKey} ${key}: device ${timings[key]} vs Dar al-Ifta ${published[index]}`)
      })
    }
  }
  assert.ok(worst <= 1, 'the worst gap to the published table is a minute')
})

test('Cairo, 6 December 2026: all six times are the published minute', () => {
  const timings = localTimings({ dateKey: '2026-12-06', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: EGYPT })
  assert.deepEqual(timings, { Fajr: '05:05', Sunrise: '06:37', Dhuhr: '11:46', Asr: '14:36', Maghrib: '16:55', Isha: '18:17' })
})

test('Egypt\'s clock changes with its own summer time, and the times move with it', () => {
  // Egypt puts the clock forward on the last Friday of April and back on the last Thursday of
  // October (2026: 24 April and 29 October). The same solar day has to read an hour later between.
  const before = localTimings({ dateKey: '2026-04-23', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: EGYPT })
  const after = localTimings({ dateKey: '2026-04-24', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: EGYPT })
  assert.equal(minutes(after.Dhuhr) - minutes(before.Dhuhr), 60, 'the day the clock goes forward, Dhuhr reads an hour later')
  const back = localTimings({ dateKey: '2026-10-30', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: EGYPT })
  const last = localTimings({ dateKey: '2026-10-29', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: EGYPT })
  assert.equal(minutes(last.Dhuhr) - minutes(back.Dhuhr), 60, 'the day the clock goes back, Dhuhr reads an hour earlier')
})

test('a method that sets Isha by minutes counts them from Maghrib, as the provider does', () => {
  // Umm al-Qura: Isha is ninety minutes after Maghrib.
  const riyadh = localTimings({ dateKey: '2026-06-21', latitude: 24.7136, longitude: 46.6753, timezone: 'Asia/Riyadh', method: 4 })
  assert.equal(minutes(riyadh.Isha) - minutes(riyadh.Maghrib), 90)
  // Lisbon: Maghrib is sunset + 3 and Isha is 77 minutes after that Maghrib, not after sunset.
  const lisbon = localTimings({ dateKey: '2026-06-21', latitude: 38.7223, longitude: -9.1393, timezone: 'Europe/Lisbon', method: 22 })
  assert.deepEqual(lisbon, { Fajr: '04:14', Sunrise: '06:12', Dhuhr: '13:43', Asr: '17:34', Maghrib: '21:08', Isha: '22:25' })
})

test('the Turkish method keeps the offsets the provider publishes', () => {
  // Diyanet moves Sunrise -7, Dhuhr +5, Asr +4 and Maghrib +7 in the provider's own answer. A device
  // computation without them would be seven minutes off the times this app shows when it is online.
  const istanbul = localTimings({ dateKey: '2026-06-21', latitude: 41.0082, longitude: 28.9784, timezone: 'Europe/Istanbul', method: 13 })
  assert.deepEqual(istanbul, { Fajr: '03:24', Sunrise: '05:25', Dhuhr: '13:11', Asr: '17:11', Maghrib: '20:47', Isha: '22:38' })
})

test('a polar summer gives no Fajr rather than a guess, so the high-latitude rule decides', () => {
  const tromso = localTimings({ dateKey: '2026-06-21', latitude: 69.6492, longitude: 18.9553, timezone: 'Europe/Oslo', method: 3 })
  assert.equal(tromso.Fajr, null)
  assert.equal(tromso.Isha, null)
  assert.ok(minutes(tromso.Dhuhr) !== null, 'Dhuhr is a fact everywhere')
})

test('a method this app cannot reproduce is refused, not approximated', () => {
  assert.equal(prayerMethodParams(15), null, 'Moonsighting is a seasonal formula, not an angle')
  assert.equal(prayerMethodParams(99), null, 'a custom method carries numbers this app never sent')
  assert.equal(prayerMethodParams(12), null, 'France: the provider shortens a short night by its own rule')
  assert.equal(localTimings({ dateKey: '2026-06-21', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris', method: 12 }), null)
  assert.equal(prayerMethodParams(5).fajrAngle, 19.5)
})

test('every computable method carries the figures the arithmetic needs', () => {
  for (const [id, row] of Object.entries(PRAYER_METHOD_PARAMS)) {
    assert.match(String(id), /^\d+$/, `${id} is a method id`)
    if (row.local === false) continue
    assert.ok(Number.isFinite(row.fajrAngle), `${id} has a Fajr angle`)
    assert.ok(Number.isFinite(row.ishaAngle) || Number.isFinite(row.ishaMinutes), `${id} has an Isha angle or interval`)
    assert.ok(row.fajrAngle > 10 && row.fajrAngle <= 21, `${id} keeps the Fajr angle sane`)
    for (const value of Object.values(row.offsets || {})) assert.ok(Number.isInteger(value) && Math.abs(value) <= 10, `${id} keeps its offsets whole and small`)
  }
})

test('a month of days carries today first and stays in one clock', () => {
  const days = localPrayerDays({ startDateKey: '2026-12-13', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: EGYPT })
  assert.equal(days.length, 35)
  assert.equal(days[0].dateKey, '2026-12-13')
  assert.equal(days[34].dateKey, '2027-01-16')
  assert.ok(days.every(day => day.timezone === 'Africa/Cairo' && day.method.id === 5))
  assert.ok(days.every(day => /^\d{2}:\d{2}$/.test(day.timings.Fajr)), 'every day has a Fajr')
})

test('the clock a place is computed in, and the method that follows it', () => {
  assert.equal(localTimeZone({ city: 'Cairo' }), 'Africa/Cairo', 'an Egyptian city is Cairo time')
  // A fix is computed in the phone's own clock, and a clock that would put solar noon outside the
  // 10:00-15:00 window no place has is refused rather than shown: an hour of wrong prayer times is
  // worse than asking the provider. On a machine whose clock is not Cairo's, that is the answer.
  const gps = localTimeZone({ city: 'Cairo', coordTag: '30.04,31.24', latitude: 30.04, longitude: 31.24 })
  assert.ok(gps === 'Africa/Cairo' || gps === '', 'a fix is computed in the phone clock, or refused')
  assert.equal(localTimeZone({ city: 'country:SA', countryCode: 'SA' }), '', 'a picked country this phone is not in has no clock without the provider')
  assert.equal(localMethodId({ city: 'Cairo' }, 'Africa/Cairo'), 5, 'Egypt is the Egyptian authority')
  assert.equal(localMethodId({ city: 'country:SA', countryCode: 'SA', method: 4 }, 'Africa/Cairo'), 4, 'a picked method wins')
  assert.equal(localMethodId({ city: 'country:PK', countryCode: 'PK' }, 'Asia/Karachi'), 1, 'Karachi follows its own method')
})

test('the nearest minute is what both published tables print', () => {
  assert.equal(clockMinutes(309.63, '', 'nearest'), '05:10')
  assert.equal(clockMinutes(309.63, '', 'down'), '05:09')
  assert.equal(clockMinutes(309.63, '', 'up'), '05:10')
  assert.equal(clockMinutes(1439.7, '', 'nearest'), '00:00', 'a minute before midnight rounds to midnight')
})
