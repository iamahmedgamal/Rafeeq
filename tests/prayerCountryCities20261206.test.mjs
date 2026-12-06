// Cities under a chosen country: the list has to be complete, every name has to be a real name,
// a city has to be a different place from its country row and from its siblings, and picking one
// has to keep the country's own method instead of falling back to Cairo's.
import test from 'node:test'
import assert from 'node:assert/strict'

const { PRAYER_COUNTRIES } = await import('../src/data/prayerCountries.js')
const { PRAYER_COUNTRY_CITIES, PRAYER_COUNTRY_CITY_COUNT, prayerCountryCities } = await import('../src/data/prayerCountryCities.js')
const { prayerLocation, prayerCountryCityPreference } = await import('../src/utils/prayerSchedule.js')

const rows = Object.entries(PRAYER_COUNTRY_CITIES)
const all = rows.flatMap(([code, cities]) => cities.map(city => ({ code, ...city })))
const countryByCode = new Map(PRAYER_COUNTRIES.map(row => [row.code, row]))
const km = (aLat, aLng, bLat, bLng) => {
  const rad = value => (value * Math.PI) / 180
  const dLat = rad(bLat - aLat)
  const dLng = rad(bLng - aLng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

test('every city belongs to a country row that exists, and Egypt is not one of them', () => {
  for (const [code] of rows) {
    assert.ok(countryByCode.has(code), `${code} must be a country row`)
    assert.notEqual(code, 'EG', 'Egyptian locations come from the governorate and town lists')
  }
})

test('each listed country carries exactly three cities and the published count is the real one', () => {
  for (const [code, cities] of rows) assert.equal(cities.length, 3, `${code} must carry three cities`)
  assert.equal(rows.length, 44, '44 countries were approved')
  assert.equal(all.length, PRAYER_COUNTRY_CITY_COUNT)
  assert.equal(PRAYER_COUNTRY_CITY_COUNT, 132)
})

test('no Arabic name and no English name repeats anywhere in the set', () => {
  const arabic = all.map(city => city.ar)
  const english = all.map(city => city.en)
  assert.equal(new Set(arabic).size, arabic.length, 'duplicate Arabic city name')
  assert.equal(new Set(english).size, english.length, 'duplicate English city name')
})

test('every name is a real name and carries no administrative prefix', () => {
  for (const city of all) {
    assert.match(city.ar, /^[\u0600-\u06FF\s\u060C().-]+$/, `${city.en}: Arabic name must be Arabic`)
    assert.match(city.en, /^['\u2018\u2019\u02BB]?\p{Script=Latin}[\p{Script=Latin} .'\u2018\u2019-]+$/u, `${city.ar}: English name must be Latin`)
    assert.ok(!/^(بلدية|محافظة|ولاية)\s/.test(city.ar), `${city.en}: administrative prefix left in ${city.ar}`)
    if (city.wd) assert.notEqual(city.wd, city.ar, `${city.en}: the recorded alias must differ from the name`)
  }
})

test('every city has finite coordinates inside the world', () => {
  for (const city of all) {
    assert.ok(Number.isFinite(city.lat) && Math.abs(city.lat) <= 90, `${city.en}: latitude`)
    assert.ok(Number.isFinite(city.lng) && Math.abs(city.lng) <= 180, `${city.en}: longitude`)
  }
})

test('a city is a different place from its country row and from its siblings', () => {
  for (const [code, cities] of rows) {
    const row = countryByCode.get(code)
    for (const city of cities) {
      const away = km(city.lat, city.lng, row.lat, row.lng)
      assert.ok(away > 2.5, `${code} ${city.en} sits ${away.toFixed(1)} km from the country row point`)
    }
    for (let i = 0; i < cities.length; i += 1) {
      for (let j = i + 1; j < cities.length; j += 1) {
        const apart = km(cities[i].lat, cities[i].lng, cities[j].lat, cities[j].lng)
        assert.ok(apart > 2.5, `${code}: ${cities[i].en} and ${cities[j].en} are ${apart.toFixed(1)} km apart`)
      }
    }
  }
})

test('the four hand rulings are in the data, not only in the report', () => {
  const kw = prayerCountryCities('KW').map(city => city.ar)
  assert.ok(kw.includes('مدينة الكويت'), 'Kuwait must offer its capital')
  assert.ok(!kw.some(name => name.includes('صباح السالم')), 'Sabah Al-Salem made way for the capital')
  const cy = prayerCountryCities('CY').map(city => city.ar)
  assert.ok(cy.includes('لارنكا'), 'Cyprus must offer Larnaca')
  assert.ok(!cy.includes('ستروفولوس'), 'the Nicosia suburb must not stand in for a city')
  assert.ok(!prayerCountryCities('OM').some(city => city.ar === 'بوشر'), 'Bawshar sits on the Muscat row point')
  // The modern form is the label; the archaic arwiki form is kept as the alias, not promoted.
  const limassol = prayerCountryCities('CY').find(city => city.en === 'Limassol')
  assert.equal(limassol.ar, 'ليماسول')
  assert.equal(limassol.wd, 'اللمسون')
  const famagusta = prayerCountryCities('CY').find(city => city.en === 'Famagusta')
  assert.equal(famagusta.ar, 'فاماغوستا')
  assert.equal(famagusta.wd, 'الماغوصة')
})

test('picking a city keeps the country method and moves only the coordinates', () => {
  for (const [code, cities] of rows) {
    const row = countryByCode.get(code)
    const base = prayerLocation('', null, code)
    for (const city of cities) {
      const picked = prayerLocation('', null, code, city.ar)
      assert.equal(picked.method, row.method, `${code}: the country method must survive the city pick`)
      assert.equal(picked.latitude, city.lat)
      assert.equal(picked.longitude, city.lng)
      assert.equal(picked.cityName, city.ar)
      assert.notEqual(picked.city, base.city, `${code}: a city needs its own cache key`)
      assert.notEqual(picked.coordTag, base.coordTag, `${code}: a city needs its own coordinate tag`)
    }
  }
})

test('an unknown city under a country falls back to the country row', () => {
  const row = prayerLocation('', null, 'SA')
  assert.deepEqual(prayerLocation('', null, 'SA', 'مكان غير موجود'), row)
  assert.deepEqual(prayerLocation('', null, 'SA', ''), row)
})

test('the stored preference reads back a string and nothing else', () => {
  const store = new Map()
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
  }
  try {
    store.set('rafeeq_prayer_country_city', JSON.stringify('الرياض'))
    assert.equal(prayerCountryCityPreference(), 'الرياض')
    store.delete('rafeeq_prayer_country_city')
    assert.equal(prayerCountryCityPreference(), '')
    store.set('rafeeq_prayer_country_city', JSON.stringify({ nope: true }))
    assert.equal(prayerCountryCityPreference(), '')
  } finally {
    delete globalThis.localStorage
  }
})
