// A time zone name is not a country. At a border the provider's zone can belong to the neighbour, and the
// prayer screen would then show that neighbour's table, method and name to someone who never left their own
// country. The rule is general, not a list of border towns: the phone knows its country from its own language
// region, the geocoder says whether the fix is inside that country, and when both agree that country wins over
// the zone name.
//
// The coordinates below were checked on 10 December 2026 against the two sources the app itself uses:
// the provider's zone for the point, and Nominatim (the reverse geocoder behind resolveDevicePlace).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localeRegion, deviceCountryWins, resolvePrayerCountry } from '../src/utils/deviceCountry.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = p => readFileSync(join(root, p), 'utf8')

test('the phone names its country from its own language, and nothing else', () => {
  assert.equal(localeRegion(['ar-EG']), 'EG')
  assert.equal(localeRegion(['ar-EG', 'en-US']), 'EG')
  assert.equal(localeRegion(['en-US', 'ar-EG']), 'US')
  assert.equal(localeRegion(['ar-EG-u-nu-latn']), 'EG')
  // A language with no region says nothing about a country.
  assert.equal(localeRegion(['ar']), '')
  assert.equal(localeRegion([]), '')
  // A region the app ships no row for is not a country it can use.
  assert.equal(localeRegion(['en-QQ']), '')
})

test('the device country wins only when the fix is inside it', () => {
  assert.equal(deviceCountryWins({ geocoded: 'EG', locale: 'EG' }), 'EG')
  // Standing in Gaza with an Egyptian phone: the point is not in Egypt, so Egypt does not take over.
  assert.equal(deviceCountryWins({ geocoded: 'PS', locale: 'EG' }), '')
  // No phone country, or no geocoder answer: nothing to compare.
  assert.equal(deviceCountryWins({ geocoded: 'EG', locale: '' }), '')
  assert.equal(deviceCountryWins({ geocoded: '', locale: 'EG' }), '')
})

test('an Egyptian fix with a Gaza zone name is read as Egypt', () => {
  // 31.2850, 34.2350 is inside Egypt (Nominatim: eg, شمال سيناء). A provider that names Asia/Gaza for it
  // must not hand the person Gaza's table.
  const decided = resolvePrayerCountry({ zoneCountry: 'PS', geocoded: 'EG', locale: 'EG' })
  assert.equal(decided.code, 'EG')
  assert.equal(decided.source, 'device')
  assert.equal(decided.ambiguous, false)
})

test('the Rafah point that started this is on the Gaza side, so the provider stands', () => {
  // 31.2870, 34.2560 is inside Gaza by both sources (Nominatim: ps, محافظة رفح; the provider: Asia/Gaza).
  // The rule does not fire there, and it must not: the answer was right.
  const decided = resolvePrayerCountry({ zoneCountry: 'PS', geocoded: 'PS', locale: 'EG' })
  assert.equal(decided.code, 'PS')
  assert.equal(decided.source, 'zone')
})

test('without a phone country, a disagreement still asks instead of guessing', () => {
  const decided = resolvePrayerCountry({ zoneCountry: 'PS', geocoded: 'EG', locale: '' })
  assert.equal(decided.code, '')
  assert.equal(decided.ambiguous, true)
  // And with nothing at all, nothing is claimed.
  const nothing = resolvePrayerCountry({ zoneCountry: '', geocoded: '', locale: '' })
  assert.equal(nothing.code, '')
  assert.equal(nothing.ambiguous, false)
})

test('the schedule asks the device country first, then the country method, and records it', () => {
  const schedule = read('src/utils/prayerSchedule.js')
  assert.match(schedule, /import \{ localeRegion, resolvePrayerCountry \} from '\.\/deviceCountry\.js'/)
  assert.match(schedule, /const decided = resolvePrayerCountry\(\{ zoneCountry, geocoded: geoCountry, locale: localeRegion\(\) \}\)/)
  // A different country means a different method: the times are fetched again with it.
  assert.match(schedule, /method: prayerCountry\(deviceCountry\)\?\.method \?\? null, countryCode: deviceCountry/)
  assert.match(schedule, /\.\.\.\(deviceCountry \? \{ deviceCountry \} : \{\}\)/)
})
