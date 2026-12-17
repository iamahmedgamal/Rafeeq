// One method for all five prayers (Ahmed's ruling, 05/12/2026): no Hanafi/Maliki choice, no school
// parameter on any request, and no setting left in the code that could turn one back on.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const day = {
  meta: { timezone: 'Africa/Cairo', method: { id: 5, name: 'Egyptian General Authority of Survey' } },
  date: { gregorian: { date: '05-12-2026' }, hijri: { date: '25-06-1448' } },
  timings: { Fajr: '05:04', Sunrise: '06:32', Dhuhr: '11:46', Asr: '14:36', Maghrib: '16:55', Isha: '18:17' }
}

test('no prayer request carries a school: Asr uses the same method as the other four', async () => {
  const { fetchPrayerCalendar } = await import('../src/utils/prayerCalendar.js')
  const real = globalThis.fetch
  const seen = []
  globalThis.fetch = async url => { seen.push(String(url)); return { ok: true, json: async () => ({ data: [day] }) } }
  try {
    await fetchPrayerCalendar({ city: 'Cairo' }, new Date('2026-12-05T10:00:00Z'))
    await fetchPrayerCalendar({ latitude: 24.71, longitude: 46.68 }, new Date('2026-12-05T10:00:00Z'))
  } finally {
    globalThis.fetch = real
  }
  assert.ok(seen.length >= 2, 'both modes asked the provider')
  for (const url of seen) assert.ok(!/[?&]school=/.test(url), `school in request: ${url}`)
  // Manual Egyptian cities ask for method 5; a GPS location leaves the method to the country.
  assert.ok(seen.some(url => /[?&]method=5/.test(url)), 'manual mode names the Egyptian Survey Authority')
  assert.ok(seen.some(url => !/[?&]method=/.test(url)), 'GPS mode lets the country decide')
})

test('school is explicit opt-in only, default carries no school parameter', () => {
  const source = readFileSync(new URL('../src/utils/prayerSchedule.js', import.meta.url), 'utf8')
    + readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
    + readFileSync(new URL('../src/utils/widgets.js', import.meta.url), 'utf8')
  assert.ok(/asrSchool/.test(source), 'explicit Asr school pick exists (17 Dec decision)')
  assert.ok(!/prayerSchool/.test(source), 'no school in the widget snapshot')
  assert.ok(/الحنفي/.test(source), 'Hanafi option labelled in prayer UI')
})
