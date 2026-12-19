// A prayer correction published from the panel has to land on the phone that is already open (19 Dec 2026).
// The screen used to read a saved day, and a saved day belonged to no table: the new angle sat unread until the
// calendar rolled over. The saved schedule now carries the table's version, so a publication invalidates it in
// the same session, and the open screens reload on the version instead of waiting for tomorrow.
import test from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
  clear: () => store.clear()
}

const { prayerTableVersion, setPrayerMethodOverrides, subscribePrayerTable } = await import('../src/data/prayerMethodParams.js')
const { prayerLocation, readPrayerSchedule, savePrayerSchedule } = await import('../src/utils/prayerSchedule.js')

const location = prayerLocation('Cairo', { ok: false }, '', '', '5')

test('the table has a version, and the same rows keep the same version', () => {
  setPrayerMethodOverrides({})
  const empty = prayerTableVersion()
  assert.match(empty, /^[0-9a-f]{1,8}$/)
  setPrayerMethodOverrides({ 5: { fajrAngle: 19.6 } })
  const corrected = prayerTableVersion()
  assert.notEqual(corrected, empty, 'a corrected row is a different table')
  setPrayerMethodOverrides({ 5: { fajrAngle: 19.6 } })
  assert.equal(prayerTableVersion(), corrected, 'the same rows are not a new table')
  setPrayerMethodOverrides({})
  assert.equal(prayerTableVersion(), empty, 'withdrawing the publication is the shipped table again')
})

test('a changed table tells the open screens, an unchanged one does not', () => {
  setPrayerMethodOverrides({})
  const seen = []
  const off = subscribePrayerTable(version => seen.push(version))
  setPrayerMethodOverrides({ 5: { fajrAngle: 19.6 } })
  assert.equal(seen.length, 1)
  setPrayerMethodOverrides({ 5: { fajrAngle: 19.6 } })
  assert.equal(seen.length, 1, 'the same publication twice is not two reloads')
  setPrayerMethodOverrides({})
  assert.equal(seen.length, 2)
  off()
  setPrayerMethodOverrides({ 5: { fajrAngle: 19.5 } })
  assert.equal(seen.length, 2, 'an unsubscribed screen is not called')
  setPrayerMethodOverrides({})
})

test('a saved day computed with the old table is computed again after a publication', () => {
  setPrayerMethodOverrides({})
  const first = readPrayerSchedule(location)
  assert.equal(first.snapshot?.source, 'device', 'Cairo with no saved day computes on the device')
  savePrayerSchedule(first)
  const before = first.snapshot.timings.Fajr
  // Nothing changed: the saved day is what the screen reads, as it always was.
  assert.deepEqual(readPrayerSchedule(location).snapshot.timings, first.snapshot.timings)

  setPrayerMethodOverrides({ 5: { fajrAngle: 18 } })
  const after = readPrayerSchedule(location)
  assert.notDeepEqual(after.snapshot.timings, first.snapshot.timings, 'the day is recomputed with the new angle')
  assert.notEqual(after.snapshot.timings.Fajr, before, 'the Fajr on screen moves')
  assert.equal(after.snapshot.prayerTable, prayerTableVersion(), 'and the saved day now carries the new version')
  setPrayerMethodOverrides({})
})

test('withdrawing the publication puts the shipped angle back on the same day', () => {
  setPrayerMethodOverrides({ 5: { fajrAngle: 18 } })
  const corrected = readPrayerSchedule(location)
  savePrayerSchedule(corrected)
  setPrayerMethodOverrides({})
  const restored = readPrayerSchedule(location)
  assert.notEqual(restored.snapshot.timings.Fajr, corrected.snapshot.timings.Fajr)
  assert.equal(restored.snapshot.prayerTable, prayerTableVersion())
})

test('a provider day is not thrown away by a table change: its times never came from our angles', () => {
  setPrayerMethodOverrides({})
  const provider = {
    snapshot: { ...readPrayerSchedule(location).snapshot, source: 'provider', dateKey: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) },
    calendar: [{ dateKey: '2099-01-01', timings: { Fajr: '05:00' } }]
  }
  delete provider.snapshot.prayerTable
  savePrayerSchedule(provider)
  const read = readPrayerSchedule(location)
  assert.equal(read.snapshot.source, 'provider', 'a provider snapshot is still the one on the device')
  setPrayerMethodOverrides({})
})
