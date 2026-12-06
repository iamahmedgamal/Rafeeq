// Country picker: the list must be complete, every row must resolve to a method the app can name,
// and a chosen country must actually send its method to the provider instead of Cairo's.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { PRAYER_COUNTRIES, prayerCountry, prayerCountryMethodId } = await import('../src/data/prayerCountries.js')
const { PRAYER_METHODS_AR } = await import('../src/utils/prayerCalendar.js')

test('the country list is complete and every row carries a nameable method', () => {
  assert.ok(PRAYER_COUNTRIES.length >= 249, `only ${PRAYER_COUNTRIES.length} countries`)
  const codes = new Set()
  for (const { code, name, lat, lng, method } of PRAYER_COUNTRIES) {
    assert.match(code, /^[A-Z]{2}$/, `bad code ${code}`)
    assert.ok(!codes.has(code), `duplicate ${code}`)
    codes.add(code)
    assert.ok(name && name.trim().length > 1, `${code} has no Arabic name`)
    assert.ok(Number.isFinite(lat) && Number.isFinite(lng), `${code} has no coordinates`)
    assert.ok(PRAYER_METHODS_AR[method], `${code} method ${method} has no Arabic label`)
  }
})

test('the countries that matter most resolve to the method the provider applies there', () => {
  assert.equal(prayerCountryMethodId('EG'), 5)
  assert.equal(prayerCountryMethodId('SA'), 4)
  assert.equal(prayerCountryMethodId('AE'), 8)
  assert.equal(prayerCountryMethodId('TR'), 13)
  assert.equal(prayerCountry('EG').name, 'مصر')
})

test('a chosen country sends its own method, not Egypt\'s', async () => {
  const realFetch = globalThis.fetch
  const seen = []
  globalThis.fetch = async url => {
    seen.push(String(url))
    const u = new URL(String(url))
    const month = u.searchParams.get('month')
    const year = u.searchParams.get('year')
    const days = []
    for (let d = 1; d <= 28; d++) {
      days.push({ date: { gregorian: { date: `${String(d).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}` }, hijri: { date: '1 Jumada II 1448' } },
        timings: { Fajr: '05:00', Dhuhr: '12:00', Asr: '15:00', Maghrib: '17:30', Isha: '19:00' },
        meta: { timezone: 'Asia/Riyadh', method: { id: 4, name: 'Umm Al-Qura University, Makkah' } } })
    }
    return { ok: true, json: async () => ({ data: days }) }
  }
  try {
    const { fetchPrayerCalendar } = await import('../src/utils/prayerCalendar.js')
    const { prayerLocation } = await import('../src/utils/prayerSchedule.js')
    const loc = prayerLocation('', null, 'SA')
    const days = await fetchPrayerCalendar(loc, new Date('2026-12-06T10:00:00Z'))
    assert.ok(days.length > 0)
    for (const url of seen) {
      const q = new URL(url).searchParams
      assert.equal(q.get('method'), '4', `wrong method in ${url}`)
      assert.equal(q.get('latitude'), String(prayerCountry('SA').lat))
      assert.equal(q.get('longitude'), String(prayerCountry('SA').lng))
    }
  } finally { globalThis.fetch = realFetch }
})

test('a country without a fix uses its largest city, not its centroid', () => {
  const near = (code, lat, lng) => {
    const row = prayerCountry(code)
    assert.ok(Math.abs(row.lat - lat) < 0.3 && Math.abs(row.lng - lng) < 0.3,
      `${code} sits at ${row.lat},${row.lng}, expected about ${lat},${lng}`)
  }
  near('TR', 41.01, 28.95)   // Istanbul, not the Anatolian centroid
  near('US', 40.71, -74.01)  // New York City, not Kansas
  near('NG', 6.45, 3.39)     // Lagos
  near('DZ', 36.73, 3.09)    // Algiers, not the Sahara
  near('RU', 55.75, 37.62)   // Moscow, not Siberia
  near('AU', -33.87, 151.21) // Sydney
  near('EG', 30.06, 31.25)   // Cairo
})

test('the screen can name the city the times are for, in Arabic', async () => {
  const { prayerLocation } = await import('../src/utils/prayerSchedule.js')
  const sa = prayerLocation('', null, 'SA')
  assert.equal(sa.cityName, 'جدة')
  assert.equal(sa.countryName, 'السعودية')
  const mt = prayerLocation('', null, 'MT')
  assert.equal(mt.cityName, 'سان باول إل بحر')
  const eg = prayerLocation('', null, 'EG')
  assert.equal(eg.cityName, 'القاهرة')
  for (const { code, city } of PRAYER_COUNTRIES) {
    assert.equal(typeof city, 'string', `${code} is missing the city field`)
    assert.ok(!/[0-9A-Za-z]/.test(city), `${code} city "${city}" is not an Arabic name`)
  }
})

test('a city name that was transliterated rather than sourced says so in its row', () => {
  const flagged = PRAYER_COUNTRIES.filter(row => row.nameUnsourced === true).map(row => row.code).sort()
  assert.deepEqual(flagged, ['FJ', 'IO', 'MT', 'NR'])
  for (const row of PRAYER_COUNTRIES.filter(r => r.nameUnsourced === true)) {
    assert.ok(row.city && row.city.trim().length > 1, `${row.code} is flagged unsourced but carries no name`)
  }
})

test('the prayer error line names the connection and does not guess the cause', async () => {
  const fs = await import('node:fs/promises')
  const src = await fs.readFile(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  const line = src.split('\n').find(l => l.includes('prayerError&&'))
  assert.ok(line, 'the prayer error line is gone')
  assert.match(line, /نت/, 'the line must name the connection the times need')
  assert.doesNotMatch(line, /مفيش نت|مافيش نت|بدون نت|مش متصل/, 'the line must not assert that the connection is missing')
})

test('coming back online refetches the times instead of waiting for a tap', async () => {
  const { onReconnect } = await import('../src/utils/reconnect.js')
  const target = new EventTarget()
  let fired = 0
  const off = onReconnect(() => { fired += 1 }, target)
  target.dispatchEvent(new Event('online'))
  assert.equal(fired, 1, 'the reconnect hook must fire when the device comes back online')
  off()
  target.dispatchEvent(new Event('online'))
  assert.equal(fired, 1, 'the listener must be removed when the screen goes away')
})

test('the unsourced name note is said on screen for exactly the four flagged countries', async () => {
  const { prayerCityNameNote } = await import('../src/data/prayerCountries.js')
  const note = 'اسم المدينة هنا بالعربي من غير مصدر منشور، والمواقيت محسوبة على إحداثياتها.'
  for (const code of ['IO', 'FJ', 'MT', 'NR']) assert.equal(prayerCityNameNote(code), note, `${code} must say the name is unsourced`)
  for (const code of ['SA', 'EG', 'DE', 'US', 'AQ', 'BV']) assert.equal(prayerCityNameNote(code), '', `${code} must not carry the note`)
})

test('the note lives inside the source disclosure, beside the method line, and nowhere else', () => {
  const src = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  const start = src.indexOf('data-testid="prayer-single-method"')
  const end = src.indexOf('</details>', start)
  const block = src.slice(start, end)
  assert.ok(block.includes('data-testid="prayer-city-name-note"'), 'the note must sit in the مصدر المواقيت block')
  assert.equal(src.split('prayer-city-name-note').length - 1, 1, 'the note must not appear a second time on the screen')
})
