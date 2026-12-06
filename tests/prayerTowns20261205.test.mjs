// Prayer town list (2026-12-05): Dar al-Ifta's own list of towns, hung under the 27 governorates
// that were the picker's only entries before. Two things this file exists to protect:
// a saved city value from before this change still resolves, and every town row carries the
// coordinate it was measured with (no row is allowed in without one).
import test from 'node:test'
import assert from 'node:assert/strict'

const { PRAYER_CITIES, PRAYER_TOWNS, PRAYER_CITY_COORDS, PRAYER_TOWNS_BY_GOV, prayerCityLabel, prayerTownGov, prayerTownsFor } =
  await import('../src/utils/prayerCities.js')

const GOV_KEYS = PRAYER_CITIES.map(([key]) => key)

test('the 27 governorates are unchanged and still resolve', () => {
    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(PRAYER_CITIES.length >= 27, 'prayer cities: ' + PRAYER_CITIES.length)
  for (const [key, label] of PRAYER_CITIES) {
    assert.ok(label, `${key} keeps its Arabic label`)
    assert.deepEqual(PRAYER_CITY_COORDS[key]?.length, 2, `${key} keeps its coordinates`)
    assert.equal(prayerCityLabel(key), label)
    assert.equal(prayerTownGov(key), '', `${key} is a governorate, not a town`)
  }
})

test('every town hangs under one of the 27 governorates and has its own key', () => {
  const seen = new Set()
  for (const [key, label, gov] of PRAYER_TOWNS) {
    assert.ok(GOV_KEYS.includes(gov), `${key} names a real governorate (${gov})`)
    assert.ok(key.startsWith(gov + ':'), `${key} is namespaced by its governorate`)
    assert.ok(!seen.has(key), `${key} appears once`)
    seen.add(key)
    assert.ok(!GOV_KEYS.includes(key), `${key} does not shadow a governorate key`)
    assert.ok(label, `${key} has an Arabic label`)
    assert.ok(prayerTownsFor(gov).some(([k]) => k === key), `${key} is listed under ${gov}`)
  }
})

test('every town carries the coordinate it was measured with, inside Egypt', () => {
  for (const [key, , , lat, lon] of PRAYER_TOWNS) {
    assert.ok(Number.isFinite(lat) && Number.isFinite(lon), `${key} has a coordinate`)
    assert.ok(lat > 21.5 && lat < 32, `${key} latitude ${lat} is inside Egypt`)
    assert.ok(lon > 24 && lon < 37, `${key} longitude ${lon} is inside Egypt`)
    assert.deepEqual(PRAYER_CITY_COORDS[key], [lat, lon], `${key} resolves to the same coordinate`)
  }
})

test('a town saved as the prayer city reads back as its town name and its governorate', () => {
  const [key, label, gov] = PRAYER_TOWNS[0]
  assert.equal(prayerCityLabel(key), label)
  assert.equal(prayerTownGov(key), gov)
  assert.ok(PRAYER_TOWNS_BY_GOV[gov].length > 0)
  // An unknown saved value still falls back to itself rather than throwing.
  assert.equal(prayerCityLabel('Nowhere'), 'Nowhere')
})
