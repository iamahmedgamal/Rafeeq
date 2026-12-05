// Lane B follow-up (2026-12-05): the app promises prayer times and a correct "today" for any country,
// so nothing may quietly fall back to Cairo when the person's place is unknown or is not Egypt.
import test from 'node:test'
import assert from 'node:assert/strict'

test('weather without a location returns nothing instead of Cairo weather', async () => {
  const { fetchLocalWeather } = await import('../src/utils/freeApis.js')
  const real = globalThis.fetch
  let called = 0
  globalThis.fetch = async () => { called++; throw new Error('no request expected') }
  try {
    assert.equal(await fetchLocalWeather(null), null)
    assert.equal(await fetchLocalWeather({}), null)
    assert.equal(called, 0)
  } finally { globalThis.fetch = real }
})

test('weather labels the place it actually fetched', async () => {
  const { fetchLocalWeather } = await import('../src/utils/freeApis.js')
  const real = globalThis.fetch
  globalThis.fetch = async () => Response.json({ current: { temperature_2m: 31.4, weather_code: 0 } })
  try {
    const w = await fetchLocalWeather({ lat: 24.7136, lng: 46.6753, city: 'الرياض' })
    assert.equal(w.city, 'الرياض')
    assert.equal(w.isGps, true)
    assert.equal(w.temp, 31)
  } finally { globalThis.fetch = real }
})

test('a non-Egypt coordinate keeps the provider method instead of Egypt\'s', async () => {
  const { fetchPrayerCalendar, prayerMethodLabel } = await import('../src/utils/prayerCalendar.js')
  const real = globalThis.fetch
  const seen = []
  globalThis.fetch = async u => {
    seen.push(new URL(u).searchParams)
    return Response.json({ data: [{ meta: { timezone: 'Asia/Riyadh', method: { id: 4, name: 'Umm Al-Qura University, Makkah' } }, date: { gregorian: { date: '05-12-2026' } }, timings: { Fajr: '05:10', Dhuhr: '11:55', Asr: '15:15', Maghrib: '17:30', Isha: '19:00' } }] })
  }
  try {
    const days = await fetchPrayerCalendar({ latitude: 24.7136, longitude: 46.6753 }, new Date('2026-12-05T09:00:00Z'))
    assert.ok(seen.length)
    for (const q of seen) {
      assert.equal(q.get('method'), null, 'GPS mode must not pin a calculation method')
      assert.equal(q.get('latitude'), '24.7136')
      assert.equal(q.get('longitude'), '46.6753')
    }
    assert.equal(days[0].method.id, 4)
    assert.notEqual(days[0].method.id, 5, 'a Riyadh coordinate must never come back on the Egyptian method')
    assert.equal(prayerMethodLabel(days[0].method), 'أم القرى بمكة المكرمة')
    assert.equal(days[0].timezone, 'Asia/Riyadh')
  } finally { globalThis.fetch = real }
})
