// Asr school (2026-12-05): AlAdhan defaults to the jumhur Asr everywhere, which is ~44 minutes off the
// Hanafi time in Pakistan/India/Bangladesh/Afghanistan (Karachi 05/12/2026: 15:23 standard, 16:07 Hanafi).
// The choice is the person's, stored, sent to the provider, and part of the cache key.
import test from 'node:test'
import assert from 'node:assert/strict'

const day = (timezone, method) => ({ meta: { timezone, method }, date: { gregorian: { date: '05-12-2026' } }, timings: { Fajr: '05:41', Dhuhr: '12:30', Asr: '15:23', Maghrib: '17:45', Isha: '19:03' } })

test('Hanafi Asr asks the provider for school=1, jumhur leaves it out', async () => {
  const { fetchPrayerCalendar } = await import('../src/utils/prayerCalendar.js')
  const real = globalThis.fetch
  const seen = []
  globalThis.fetch = async u => {
    const q = new URL(u).searchParams
    seen.push(q)
    const egypt = q.get('method') === '5'
    return Response.json({ data: [day(egypt ? 'Africa/Cairo' : 'Asia/Karachi', { id: egypt ? 5 : 1, name: egypt ? 'Egyptian General Authority of Survey' : 'University of Islamic Sciences, Karachi' })] })
  }
  try {
    await fetchPrayerCalendar({ latitude: 24.8607, longitude: 67.0011 }, new Date('2026-12-05T09:00:00Z'))
    assert.ok(seen.length && seen.every(q => q.get('school') === null), 'jumhur sends no school parameter')
    seen.length = 0
    await fetchPrayerCalendar({ latitude: 24.8607, longitude: 67.0011, school: 1 }, new Date('2026-12-05T09:00:00Z'))
    assert.ok(seen.length && seen.every(q => q.get('school') === '1'), 'GPS + Hanafi sends school=1')
    seen.length = 0
    await fetchPrayerCalendar({ city: 'Cairo', school: 1 }, new Date('2026-12-05T09:00:00Z'))
    assert.ok(seen.length && seen.every(q => q.get('school') === '1' && q.get('method') === '5'), 'manual Egypt + Hanafi keeps method 5 and adds school=1')
  } finally { globalThis.fetch = real }
})

test('switching the Asr school drops the cached schedule and refetches with it', async () => {
  const { prayerLocation, readPrayerSchedule, loadPrayerSchedule, savePrayerSchedule, setPrayerAsrSchool } = await import('../src/utils/prayerSchedule.js')
  const store = new Map()
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  const real = globalThis.fetch
  globalThis.fetch = async u => String(u).includes('nominatim') ? Response.json({ address: { city: 'كراتشي' } }) : Response.json({ data: [day('Asia/Karachi', { id: 1, name: 'Karachi' })] })
  try {
    const loc = prayerLocation('', { ok: true, lat: 24.8607, lng: 67.0011 })
    assert.equal(loc.school, 0)
    const first = await loadPrayerSchedule(loc, new Date('2026-12-05T09:00:00Z'))
    assert.equal(first.snapshot.school, 0)
    savePrayerSchedule(first)
    assert.ok(readPrayerSchedule(loc).snapshot, 'cache is reused while the school is unchanged')
    setPrayerAsrSchool(1)
    const hanafi = prayerLocation('', { ok: true, lat: 24.8607, lng: 67.0011 })
    assert.equal(hanafi.school, 1)
    assert.equal(readPrayerSchedule(hanafi).snapshot, null, 'a Hanafi choice must not read jumhur times from the cache')
    const second = await loadPrayerSchedule(hanafi, new Date('2026-12-05T09:00:00Z'))
    assert.equal(second.snapshot.school, 1)
    savePrayerSchedule(second)
    assert.ok(readPrayerSchedule(hanafi).snapshot, 'the Hanafi schedule is cached separately')
  } finally { globalThis.fetch = real; delete globalThis.localStorage }
})
