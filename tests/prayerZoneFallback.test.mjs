import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { inferredCountryCode, inferredPlace, prayerLocation } from '../src/utils/prayerSchedule.js'
import { countryForTimeZone } from '../src/data/timeZoneCountries.js'

test('the phone time zone names the country the app already ships a row for', () => {
  assert.equal(countryForTimeZone('Asia/Riyadh'), 'SA')
  assert.equal(countryForTimeZone('Asia/Kuwait'), 'KW')
  assert.equal(countryForTimeZone('Africa/Lagos'), 'NG')
  assert.equal(countryForTimeZone('Africa/Nairobi'), 'KE')
  assert.equal(countryForTimeZone('Europe/Stockholm'), 'SE')
  assert.equal(countryForTimeZone('Europe/Kiev'), 'UA', 'the old zone name still resolves')
  assert.equal(countryForTimeZone('America/Puerto_Rico'), 'PR')
  for (const bad of ['', 'Not/AZone', null, undefined]) {
    assert.equal(countryForTimeZone(bad), '', `${bad} maps to nothing`)
  }
})

test('a zone with a country row gives that country; Egypt and unknown zones keep the old path', () => {
  assert.equal(inferredCountryCode('Asia/Riyadh'), 'SA')
  assert.equal(inferredCountryCode('Asia/Kuwait'), 'KW')
  assert.equal(inferredCountryCode('Africa/Cairo'), '', 'Egypt stays on the city path, not a country row')
  assert.equal(inferredCountryCode('Not/AZone'), '', 'an unknown zone leaves the Cairo fallback alone')
  assert.equal(inferredCountryCode(''), '')
})

test('the zone names a city too, and it is used when the country ships that city', () => {
  assert.deepEqual(inferredPlace('Asia/Riyadh'), { code: 'SA', city: 'الرياض' })
  assert.equal(inferredPlace('Asia/Riyadh').city, 'الرياض', 'the zone city wins over the country row')
  assert.deepEqual(inferredPlace('Africa/Cairo'), { code: '', city: '' })
  assert.deepEqual(inferredPlace('Not/AZone'), { code: '', city: '' })
})

test('the inferred place produces its own coordinates and method, not Egypt\'s and not Jeddah\'s', () => {
  const place = inferredPlace('Asia/Riyadh')
  const loc = prayerLocation('', { ok: false }, place.code, place.city)
  assert.equal(loc.city, 'country:SA:الرياض')
  assert.equal(loc.latitude, 24.68773, 'Riyadh, the city the phone says it is in')
  assert.equal(loc.longitude, 46.72185)
  assert.equal(loc.method, 4, 'Umm al-Qura, the method the provider applies in Saudi Arabia')
  assert.equal(loc.countryName, 'السعودية')
  assert.equal(loc.cityName, 'الرياض')
  assert.equal(loc.coordTag, '24.69,46.72')
  const egypt = prayerLocation('', { ok: false }, '', '')
  assert.notEqual(loc.method, egypt.method)
  assert.notEqual(loc.latitude, egypt.latitude)
})

test('a zone city the country does not ship falls back to the country row', () => {
  const loc = prayerLocation('', { ok: false }, 'SA', 'مدينة مش في القايمة')
  assert.equal(loc.city, 'country:SA')
  assert.equal(loc.latitude, 21.49012, 'the row city, Jeddah')
  assert.equal(loc.cityName, 'جدة')
  assert.equal(loc.method, 4)
})

test('with no zone and no fix the times stay on Cairo, exactly as before', () => {
  const place = inferredPlace('Not/AZone')
  const loc = prayerLocation('', { ok: false }, place.code, place.city)
  assert.equal(loc.city, 'Cairo')
  assert.equal(loc.method, undefined)
  assert.equal(loc.coordTag, '')
  assert.equal(loc.countryName, undefined)
})

test('the screen passes the inferred place in, shows it, and says the times came from the phone', () => {
  const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes("const inferred = !country && !city && !pos?.ok ? inferredPlace() : { code: '', city: '' }"), 'inferred only when nothing was picked and there is no fix')
  assert.ok(src.includes('const place = country || inferred.code'), 'a real pick wins over the zone')
  assert.ok(src.includes('const shownCountry = country || zoneCountry'), 'the country picker shows the country the times are on')
  assert.ok(src.includes('const shownCountryCity = country ? countryCity : zoneCity'), 'and the city picker shows the city')
  assert.ok(src.includes('حسب توقيت الموبايل'), 'the refusal banner says the place came from the phone')
  assert.ok(src.includes('فبنعرض مواقيت {fallbackPlace}{zoneHint}'), 'both refusal banners name the real place')
  assert.ok(src.includes('المدينة دي جاية من توقيت الموبايل مش من موقعك'), 'the travel note stops telling a non-Egyptian to use his location')
})
