// A day that names a country's published table is making a claim about where its times came from. The claim has to
// be derived from what the override actually replaced, not from the fact that a country has a table: an override
// that cannot compute hands back the provider's own object, and a day carrying «على طريقة الهيئة» over the
// provider's numbers names a source the reader cannot check against their own adhan.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fetchPrayerCalendar } from '../src/utils/prayerCalendar.js'
import { applyCountryOverride, countryOverride } from '../src/utils/prayerCountryOverride.js'

const provider = { Fajr: '05:12', Sunrise: '06:20', Dhuhr: '11:48', Asr: '15:05', Maghrib: '17:30', Isha: '18:40' }
const providerDay = timezone => ({
  meta: { timezone },
  date: { gregorian: { date: '09-12-2026' }, readable: '09 Dec 2026' },
  timings: { ...provider }
})
const stubFetch = timezone => {
  const real = globalThis.fetch
  globalThis.fetch = async () => Response.json({ data: [providerDay(timezone)] })
  return () => { globalThis.fetch = real }
}

test('an override with no place to compute hands back the provider object itself', () => {
  const same = applyCountryOverride(provider, countryOverride('YE'), { dateKey: '2026-12-09', latitude: undefined, longitude: undefined, timezone: 'Asia/Aden' })
  assert.equal(same, provider, 'nothing computed means the same object, which is what a call site can test')
  const applied = applyCountryOverride(provider, countryOverride('YE'), { dateKey: '2026-12-09', latitude: 15.35, longitude: 44.21, timezone: 'Asia/Aden' })
  assert.notEqual(applied, provider, 'a computed day is a new object')
  assert.notEqual(applied.Dhuhr, provider.Dhuhr, 'and it carries the table time')
})

test('a day whose override did not apply carries no country table', async () => {
  // A city pick carries no coordinates here, and the provider's zone for it is one the calendar accepts, so the
  // override runs with nothing to compute from. That is the case this file exists for.
  const restore = stubFetch('Africa/Cairo')
  try {
    const days = await fetchPrayerCalendar({ city: 'Sanaa', countryCode: 'YE' }, new Date('2026-12-09T12:00:00Z'))
    assert.ok(days.length > 0, 'the calendar came back')
    for (const day of days) {
      assert.ok(!('countryTable' in day), `${day.dateKey}: the day names a country table it did not apply`)
      assert.equal(day.timings.Dhuhr, provider.Dhuhr, "the times are still the ones the provider answered")
    }
  } finally { restore() }
})

test('a day whose override applied carries the country table and the table time', async () => {
  const restore = stubFetch('Asia/Aden')
  try {
    const days = await fetchPrayerCalendar({ latitude: 15.35, longitude: 44.21, countryCode: 'YE' }, new Date('2026-12-09T12:00:00Z'))
    const day = days[0]
    assert.equal(day.countryTable, 'YE', 'a day the table changed is marked with it')
    assert.notEqual(day.timings.Dhuhr, provider.Dhuhr, 'and shows the table’s own minute')
  } finally { restore() }
})

test('no call site marks a day before the override has replaced a time', () => {
  const calendar = fs.readFileSync(new URL('../src/utils/prayerCalendar.js', import.meta.url), 'utf8')
  const schedule = fs.readFileSync(new URL('../src/utils/prayerSchedule.js', import.meta.url), 'utf8')
  assert.doesNotMatch(calendar, /\.\.\.\(override \? \{ countryTable:/, 'the calendar marks a day for having an override, not for using it')
  assert.doesNotMatch(schedule, /\.\.\.day, countryTable: code,\n\s+timings:/, 'the schedule spreads the country onto every day')
  assert.match(calendar, /override && timings !== day\.timings \? \{ countryTable: countryCode\.toUpperCase\(\) \}/)
  assert.match(schedule, /return timings === day\.timings \? day : \{ \.\.\.day, countryTable: code, timings \}/)
})
