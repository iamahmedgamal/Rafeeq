// A country's own published table wins over the provider's computation, and the numbers here are
// checked against one such table rather than against an opinion.
//
// Reference, read 09/12/2026 from https://awqaf.ye/Home/payertimespage: Sanaa, 16/11/2026 (Monday,
// 5 Jumada II 1448) gives Fajr 4:50, Shuruq 6:05, Dhuhr 11:57, Asr 3:04, Maghrib 5:40, Isha 6:36.
// The provider (AlAdhan, MWL, method 3) gives 04:51, 06:06, 11:48, 15:05, 17:30, 18:40 for the same
// place and day.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { solarDay } from '../src/utils/prayerSolar.js'
import { applyCountryOverride, countryOverride, overrideDetail } from '../src/utils/prayerCountryOverride.js'
import { PRAYER_OVERRIDES } from '../src/data/prayerCountryOverrides.js'

const SANAA = { latitude: 15.3694, longitude: 44.1910, timezone: 'Asia/Aden', dateKey: '2026-11-16' }
const provider = {
  Fajr: '04:51 (AST)', Sunrise: '06:06 (AST)', Dhuhr: '11:48 (AST)',
  Asr: '15:05 (AST)', Maghrib: '17:30 (AST)', Isha: '18:40 (AST)',
}

test('the sun for Sanaa reproduces what the provider answered', () => {
  const day = solarDay(SANAA)
  assert.ok(day, 'the solar day must be computed')
  const near = (value, expected, label) => {
    assert.ok(Math.abs(value - expected) < 0.2, `${label}: ${value} vs ${expected}`)
  }
  near(day.transit, 11 * 60 + 47.97, 'transit')
  near(day.sunset, 17 * 60 + 30.15, 'sunset')
  near(day.sunrise, 6 * 60 + 5.79, 'sunrise')
  near(day.timeAtAngle(-18, false), 4 * 60 + 51.25, 'fajr 18')
  near(day.timeAtAngle(-17, true), 18 * 60 + 40.38, 'isha 17')
})

test('the Yemeni table lands on its own published minutes', () => {
  const timings = applyCountryOverride(provider, countryOverride('YE'), SANAA)
  assert.equal(timings.Dhuhr, '11:57 (AST)', 'Dhuhr is the transit plus the published precaution')
  assert.equal(timings.Maghrib, '17:40 (AST)', 'Maghrib is the sunset plus the published precaution')
  assert.equal(timings.Isha, '18:36 (AST)', 'Isha is the published 16 degrees, not the provider 17')
  assert.equal(timings.Fajr, provider.Fajr, 'Fajr is left as the provider answered it')
  assert.equal(timings.Asr, provider.Asr, 'Asr is left as the provider answered it')
  assert.equal(timings.Sunrise, provider.Sunrise, 'Sunrise is left as the provider answered it')
})

test('a country with no published table keeps the provider times untouched', () => {
  assert.equal(countryOverride('EG'), null)
  assert.equal(countryOverride(''), null)
  assert.equal(countryOverride(undefined), null)
  assert.equal(applyCountryOverride(provider, null, SANAA), provider, 'no override means the same object')
  const withoutPlace = applyCountryOverride(provider, countryOverride('YE'), { dateKey: '2026-11-16' })
  assert.equal(withoutPlace, provider, 'no coordinates means nothing to compute')
})

test('the override is never earlier than the published table', () => {
  const timings = applyCountryOverride(provider, countryOverride('YE'), SANAA)
  const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
  assert.ok(minutes(timings.Dhuhr) >= 11 * 60 + 57, 'Dhuhr never precedes 11:57')
  assert.ok(minutes(timings.Maghrib) >= 17 * 60 + 40, 'Maghrib never precedes 17:40')
  assert.ok(minutes(timings.Isha) >= 18 * 60 + 36, 'Isha never precedes 18:36')
})

test('every override row carries a published source, a read date and its evidence', () => {
  const keys = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
  for (const [code, row] of Object.entries(PRAYER_OVERRIDES)) {
    assert.match(code, /^[A-Z]{2}$/, `${code} is a country code`)
    assert.ok(['ihtiyat', 'angles'].includes(row.kind), `${code} names its kind`)
    assert.match(row.source, /^https:\/\//, `${code} cites the page it was read from`)
    assert.match(row.readAt, /^\d{4}-\d{2}-\d{2}$/, `${code} says when it was read`)
    assert.ok(String(row.evidence || '').length > 40, `${code} writes down the measurement behind its numbers`)
    assert.ok(row.bodyPhrase, `${code} names the body the way the screen prints it`)
    for (const [prayer, minutes] of Object.entries(row.ihtiyat || {})) {
      assert.ok(keys.includes(prayer), `${code} applies minutes to a real prayer`)
      assert.ok(Number.isFinite(minutes) && minutes >= 0 && minutes <= 30, `${code} keeps the precaution sane`)
    }
    if (row.ishaAngle !== undefined) assert.ok(row.ishaAngle >= 10 && row.ishaAngle <= 21, `${code} keeps the angle sane`)
  }
})

test('the screen names the country table only when those times are the ones shown', () => {
  const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(src, /const countryTable = countryOverride\(prayers\?\.countryTable\)/, 'the line follows the snapshot, not the country picker')
  assert.match(src, /المواقيت على طريقة \$\{countryTable\.bodyPhrase\}/, 'the line names the body')
  assert.match(src, /overrideDetail\(countryTable\)/, 'and says what the table adds')
  assert.match(src, /مفيش طريقة منشورة لبلدك عند AlAdhan/, 'the default is a fact about the provider, not about the country')
  assert.doesNotMatch(src, /مفيش جهة منشورة لبلدك\)/, 'the old claim about the country is gone')
})

test('the calendar applies the override and marks the day with the country it used', () => {
  const src = fs.readFileSync(new URL('../src/utils/prayerCalendar.js', import.meta.url), 'utf8')
  assert.match(src, /const override = countryOverride\(countryCode\)/)
  assert.match(src, /const timings = applyCountryOverride\(day\.timings, override, \{ dateKey, latitude, longitude, timezone \}\)/)
  assert.match(src, /countryTable: countryCode\.toUpperCase\(\)/)
})

test('a fix with no country picked takes the country from the provider zone, confirmed by the geocode', () => {
  const src = fs.readFileSync(new URL('../src/utils/prayerSchedule.js', import.meta.url), 'utf8')
  assert.match(src, /const devicePlace = location\.coordTag \? await resolveDevicePlace\(location\.latitude, location\.longitude\)/)
  assert.match(src, /const zoneCountry = countryForTimeZone\(days\[0\]\?\.timezone \|\| ''\)/)
  assert.match(src, /if \(zoneCountry && geoCountry && zoneCountry !== geoCountry\) countryAmbiguous = true/)
  assert.match(src, /days = days\.map\(day => \(\{ \.\.\.day, countryTable: code,/)
  assert.match(src, /countryAmbiguous: true/)
})

test('the geocoder returns the country of the fix, not only the city name', () => {
  const src = fs.readFileSync(new URL('../src/utils/freeApis.js', import.meta.url), 'utf8')
  assert.match(src, /export async function resolveDevicePlace\(lat,lng\)/)
  assert.match(src, /address\?\.country_code/)
  assert.match(src, /export async function resolveDeviceCity\(lat,lng\) \{\n  const \{ city \} = await resolveDevicePlace/)
})

test('a fix on a border asks for the country instead of guessing one', () => {
  const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(src, /data-testid="prayer-country-ambiguous"/)
  assert.match(src, /اختار بلدك من القايمة فوق/)
})
