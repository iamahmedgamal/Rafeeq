// High latitudes: the days the provider cannot answer for, and the four rules that stand in.
//
// The values fed in below are what the provider actually returned for those places on those days
// (checked 10 December 2026 through the app's own fetchPrayerCalendar). Tromsø on 21 June came back
// with 00:46 for Fajr, for sunrise and for Isha: the same minute for three different events, which
// the app used to print and to schedule. Reykjavik the same day came back with Maghrib 00:03 and
// Isha 00:52, which are real times on the following morning.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  HIGH_LATITUDE_RULES, highLatitudeRuleById, applyHighLatitude, applyHighLatitudeToDays,
  normalizeDayTimes, prayerOrderProblems, nightSpan, dayTimesUsable,
} from '../src/utils/highLatitude.js'
import { prayerInstant, formatPrayerTime } from '../src/utils/prayerCalendar.js'

const TROMSO = { dateKey: '2026-06-21', latitude: 69.6492, longitude: 18.9553, timezone: 'Europe/Oslo' }
const REYKJAVIK = { dateKey: '2026-06-21', latitude: 64.13548, longitude: -21.89541, timezone: 'Atlantic/Reykjavik' }

// What the provider answered, verbatim.
const tromsoDay = { Fajr: '00:46', Sunrise: '00:46', Dhuhr: '12:46', Asr: '18:00', Maghrib: '00:46', Isha: '00:46' }
const reykjavikDay = { Fajr: '02:04', Sunrise: '02:55', Dhuhr: '13:29', Asr: '18:40', Maghrib: '00:03', Isha: '00:52' }

const minutesOf = value => {
  const [h, m] = String(value).split(':')
  return Number(h) * 60 + Number(m)
}
const increasing = timings => prayerOrderProblems(timings).length === 0

test('the four rules are offered, each with a line of explanation and the body behind it', () => {
  assert.deepEqual(HIGH_LATITUDE_RULES.map(r => r.id), ['seventh', 'middle', 'angle', 'nearest'])
  for (const rule of HIGH_LATITUDE_RULES) {
    assert.ok(rule.note.length > 20, `${rule.id} explains itself`)
    assert.ok(rule.source.length > 3, `${rule.id} names its source`)
    assert.ok(rule.label.length > 2)
  }
  // The default is the one the MWL method divides the night with.
  assert.equal(highLatitudeRuleById(undefined).id, 'seventh')
  assert.equal(highLatitudeRuleById('nonsense').id, 'seventh')
})

test('a time after midnight keeps the day it belongs to', () => {
  // Reykjavik's Maghrib is 00:03 the next morning, not 00:03 yesterday.
  const wrapped = normalizeDayTimes(reykjavikDay)
  assert.equal(wrapped.Maghrib, '24:03')
  assert.equal(wrapped.Isha, '24:52')
  assert.ok(increasing(wrapped), `order after wrapping: ${prayerOrderProblems(wrapped).join(', ')}`)
  const maghrib = prayerInstant('2026-06-21', '24:03', 'Atlantic/Reykjavik')
  const isha = prayerInstant('2026-06-21', '24:52', 'Atlantic/Reykjavik')
  assert.ok(maghrib && isha && isha > maghrib, 'the wrapped times are ordered in real time too')
  assert.equal(formatPrayerTime('24:03'), '12:03 ص')
  // An ordinary day is left exactly as it was.
  const plain = { Fajr: '05:07', Sunrise: '06:31', Dhuhr: '11:48', Asr: '14:55', Maghrib: '16:55', Isha: '18:18' }
  assert.deepEqual(normalizeDayTimes(plain), plain)
})

test('Reykjavik on 21 June: real times, no rule needed, and every prayer in order', () => {
  const result = applyHighLatitude({ timings: reykjavikDay, ...REYKJAVIK })
  assert.equal(result.warning, '', 'a day with a real sunset needs no warning')
  assert.equal(result.applied, '')
  assert.ok(increasing(result.timings))
  assert.ok(minutesOf(result.timings.Maghrib) > minutesOf(result.timings.Sunrise), 'Maghrib after sunrise')
  assert.ok(minutesOf(result.timings.Isha) > minutesOf(result.timings.Maghrib), 'Isha after Maghrib')
  assert.ok(dayTimesUsable({ timings: result.timings }))
})

test('Tromso on 21 June: the sun never sets, so no time is claimed and nothing is notified', () => {
  // There is no sunset to divide, so no rule can produce a night. The app says so rather than print 00:46
  // three times.
  assert.equal(nightSpan(TROMSO), null)
  // The three night-dividing rules need a night that exists at this place, and there is none.
  for (const rule of HIGH_LATITUDE_RULES.filter(r => r.id !== 'nearest')) {
    const result = applyHighLatitude({ timings: tromsoDay, ...TROMSO, rule: rule.id })
    assert.ok(result.warning.length > 20, `${rule.id} warns instead of printing`)
    assert.equal(dayTimesUsable({ timings: result.timings, timeWarning: result.warning }), false, `${rule.id} is not usable`)
  }
})

test('the nearest-latitude rule answers for Tromso in June, in order, with no warning', () => {
  // The sun does set a few degrees south of Tromso that night, so the whole day is recomputed there: sunrise
  // and Maghrib are real times again instead of the provider's 00:46 three times over.
  const result = applyHighLatitude({ timings: tromsoDay, ...TROMSO, rule: 'nearest' })
  assert.equal(result.applied, 'nearest')
  assert.equal(result.warning, '', 'the rule can stand behind this day')
  assert.ok(increasing(result.timings), prayerOrderProblems(result.timings).join(', '))
  assert.ok(result.latitudeUsed < TROMSO.latitude && result.latitudeUsed > 60, `latitude used: ${result.latitudeUsed}`)
  assert.ok(minutesOf(result.timings.Fajr) < minutesOf(result.timings.Sunrise), 'Fajr before sunrise')
  assert.ok(minutesOf(result.timings.Sunrise) < minutesOf(result.timings.Dhuhr), 'sunrise before Dhuhr')
  assert.ok(minutesOf(result.timings.Dhuhr) < minutesOf(result.timings.Asr), 'Dhuhr before Asr')
  assert.ok(minutesOf(result.timings.Asr) < minutesOf(result.timings.Maghrib), 'Asr before Maghrib')
  assert.ok(minutesOf(result.timings.Maghrib) < minutesOf(result.timings.Isha), 'Isha after Maghrib')
  assert.ok(dayTimesUsable({ timings: result.timings }), 'this day may be printed and scheduled')
  // Solar noon does not move with latitude: the provider's Dhuhr is kept.
  assert.equal(result.timings.Dhuhr, tromsoDay.Dhuhr)
})

test('the one-seventh rule divides the night and keeps the sequence', () => {
  // A place where the sun does set but 18 degrees is never reached: Helsinki in late June.
  const helsinki = { dateKey: '2026-06-21', latitude: 60.1699, longitude: 24.9384, timezone: 'Europe/Helsinki' }
  const day = { Fajr: '03:53', Sunrise: '03:53', Dhuhr: '13:22', Asr: '18:30', Maghrib: '22:52', Isha: '00:20' }
  const span = nightSpan(helsinki)
  assert.ok(span && span.night > 0 && span.night < 1440, 'a night exists at this latitude')
  const result = applyHighLatitude({ timings: day, ...helsinki, rule: 'seventh' })
  assert.equal(result.applied, 'seventh')
  assert.equal(result.warning, '')
  assert.ok(increasing(result.timings), prayerOrderProblems(result.timings).join(', '))
  // A seventh of the night, on both ends.
  const share = span.night / 7
  assert.ok(Math.abs(minutesOf(result.timings.Fajr) - (span.sunriseNext - share)) <= 1)
  assert.ok(Math.abs(minutesOf(result.timings.Isha) - (span.sunset + share)) <= 1)
  assert.ok(minutesOf(result.timings.Fajr) < minutesOf(result.timings.Sunrise), 'Fajr before sunrise')
  assert.ok(minutesOf(result.timings.Isha) > minutesOf(result.timings.Maghrib), 'Isha after Maghrib')
})

test('the middle-of-the-night rule puts both ends at solar midnight, a day apart, and never on one minute', () => {
  const helsinki = { dateKey: '2026-06-21', latitude: 60.1699, longitude: 24.9384, timezone: 'Europe/Helsinki' }
  const day = { Fajr: '03:53', Sunrise: '03:53', Dhuhr: '13:22', Asr: '18:30', Maghrib: '22:52', Isha: '00:20' }
  const result = applyHighLatitude({ timings: day, ...helsinki, rule: 'middle' })
  assert.equal(result.applied, 'middle')
  assert.equal(result.warning, '')
  // Fajr just after midnight, Isha just before the next one: ordered in real time, and never the same minute.
  assert.ok(minutesOf(result.timings.Fajr) < 180, `Fajr near midnight: ${result.timings.Fajr}`)
  assert.ok(minutesOf(result.timings.Isha) > 1440, `Isha on the next day: ${result.timings.Isha}`)
  assert.notEqual(minutesOf(result.timings.Fajr) % 1440, minutesOf(result.timings.Isha) % 1440)
  assert.ok(increasing(result.timings), prayerOrderProblems(result.timings).join(', '))
})

test('two prayers on the same clock minute is always a problem, whichever rule produced it', () => {
  const clash = { Fajr: '04:43', Sunrise: '04:43', Dhuhr: '13:03', Asr: '17:23', Maghrib: '21:21', Isha: '22:45' }
  assert.ok(prayerOrderProblems(clash).some(p => p.includes('both at')), prayerOrderProblems(clash).join(' / '))
  // The same minute a day apart is the same clock minute to the person reading it.
  const across = { Fajr: '00:48', Sunrise: '03:53', Dhuhr: '13:22', Asr: '18:30', Maghrib: '22:52', Isha: '24:48' }
  assert.ok(prayerOrderProblems(across).some(p => p.includes('both at')), prayerOrderProblems(across).join(' / '))
})

test('the reduced-angle rule lowers the angle until the sun reaches it', () => {
  // London on 21 June: the sun dips to about -15 degrees, so 18 is unreachable and 14 is not.
  const london = { dateKey: '2026-06-21', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' }
  const day = { Fajr: '04:43', Sunrise: '04:43', Dhuhr: '13:03', Asr: '17:23', Maghrib: '21:21', Isha: '22:45' }
  const result = applyHighLatitude({ timings: day, ...london, rule: 'angle' })
  assert.equal(result.applied, 'angle')
  assert.ok(result.angle < 18 && result.angle >= 12, `angle used: ${result.angle}`)
  assert.ok(increasing(result.timings), prayerOrderProblems(result.timings).join(', '))
  assert.ok(minutesOf(result.timings.Fajr) < minutesOf(result.timings.Sunrise))
  assert.ok(minutesOf(result.timings.Isha) > minutesOf(result.timings.Maghrib))
})

test('every rule keeps an ordinary Egyptian day untouched', () => {
  const cairo = { dateKey: '2026-12-10', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo' }
  const day = { Fajr: '05:07', Sunrise: '06:31', Dhuhr: '11:48', Asr: '14:55', Maghrib: '16:55', Isha: '18:18' }
  for (const rule of HIGH_LATITUDE_RULES) {
    const result = applyHighLatitude({ timings: day, ...cairo, rule: rule.id })
    assert.equal(result.applied, '', `${rule.id} must not touch a normal day`)
    assert.equal(result.warning, '')
    assert.deepEqual(result.timings, day)
  }
})

test('a whole calendar is passed through, and a day that cannot be stood behind is marked', () => {
  const days = applyHighLatitudeToDays([
    { dateKey: '2026-06-21', timezone: 'Europe/Oslo', timings: tromsoDay },
    { dateKey: '2026-06-21', timezone: 'Atlantic/Reykjavik', timings: reykjavikDay },
  ], { latitude: 64.13548, longitude: -21.89541, rule: 'seventh' })
  assert.ok(days[0].timeWarning, 'Tromso carries the warning')
  assert.equal(days[1].timeWarning, undefined)
  assert.equal(days[1].timings.Maghrib, '24:03')
})
