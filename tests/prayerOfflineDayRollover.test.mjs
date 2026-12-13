// A new day with no network: the cached month already holds today's times, so the screen must
// still show them instead of going empty. Without a cached day the failure must still surface.
import test from 'node:test'
import assert from 'node:assert/strict'

const realFetch = globalThis.fetch
function withStorage(store) {
  globalThis.localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v) },
    removeItem: k => { delete store[k] }
  }
  return store
}
const day = (dateKey, extra = {}) => ({ dateKey, timezone: 'Africa/Cairo', timings: { Fajr: '05:12', Dhuhr: '11:55', Asr: '15:10', Maghrib: '17:02', Isha: '18:20' }, hijri: '17 Jumada II 1448', date: dateKey, method: { id: 5, name: 'Egyptian General Authority of Survey' }, isEgypt: true, ...extra })

test('a new day offline uses the cached month instead of going empty', async () => {
  const store = withStorage({
    rafeeq_prayer_times: JSON.stringify({ ...day('2026-12-05'), city: 'Cairo', coordTag: '', locationIsGps: false, gov: 'القاهرة', timezoneVersion: 2 }),
    rfq_prayer_calendar: JSON.stringify([day('2026-12-05'), day('2026-12-06'), day('2026-12-07')])
  })
  globalThis.fetch = () => Promise.reject(new Error('offline'))
  try {
    const { loadPrayerSchedule, prayerLocation } = await import('../src/utils/prayerSchedule.js')
    const out = await loadPrayerSchedule(prayerLocation('Cairo', null), new Date('2026-12-06T10:00:00+02:00'))
    assert.equal(out.snapshot.dateKey, '2026-12-06')
    assert.equal(out.snapshot.timings.Maghrib, '17:02')
    assert.equal(out.refreshed, false)
    assert.equal(out.snapshot.offline, true)
    assert.equal(out.snapshot.gov, 'القاهرة')
  } finally { globalThis.fetch = realFetch; delete globalThis.localStorage; assert.ok(store) }
})

test('no cache and no network still shows today, computed on the device', async () => {
  withStorage({})
  globalThis.fetch = () => Promise.reject(new Error('offline'))
  try {
    const { loadPrayerSchedule, prayerLocation } = await import('../src/utils/prayerSchedule.js')
    const out = await loadPrayerSchedule(prayerLocation('Cairo', null), new Date('2026-12-06T10:00:00+02:00'))
    assert.equal(out.snapshot.dateKey, '2026-12-06')
    assert.equal(out.snapshot.timezone, 'Africa/Cairo')
    assert.equal(out.snapshot.source, 'device', 'the screen must be able to say where these came from')
    assert.equal(out.snapshot.offline, true)
    assert.deepEqual(out.snapshot.method, { id: 5, name: 'Egyptian General Authority of Survey' })
    // Cairo, 6 December 2026, Egyptian General Authority of Survey — the same six minutes Dar al-Ifta
    // publishes for that day (tests/prayerLocal20261213.test.mjs holds the full measurement).
    assert.deepEqual(out.snapshot.timings, { Fajr: '05:05', Sunrise: '06:37', Dhuhr: '11:46', Asr: '14:36', Maghrib: '16:55', Isha: '18:17' })
    assert.equal(out.snapshot.gov, 'القاهرة')
    assert.ok(out.calendar.some(day => day.dateKey > '2026-12-06'), 'the month ahead comes with it, so the next offline day has times')
  } finally { globalThis.fetch = realFetch; delete globalThis.localStorage }
})

test('a place whose clock this app cannot name still surfaces the failure', async () => {
  // A country picked on the screen while the phone is in another one: there is no clock to compute in
  // without the provider, and a wrong clock is an hour of wrong prayer times. The screen keeps its
  // honest empty state instead of a number nobody can stand behind.
  withStorage({})
  const realFetch = globalThis.fetch
  globalThis.fetch = () => Promise.reject(new Error('offline'))
  try {
    const { loadPrayerSchedule, prayerLocation } = await import('../src/utils/prayerSchedule.js')
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone
    const away = here === 'Asia/Tokyo' ? 'Africa/Lagos' : 'Asia/Tokyo'
    const country = away === 'Asia/Tokyo' ? 'JP' : 'NG'
    await assert.rejects(() => loadPrayerSchedule(prayerLocation('', null, country), new Date('2026-12-06T10:00:00+02:00')))
  } finally { globalThis.fetch = realFetch; delete globalThis.localStorage }
})
