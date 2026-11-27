import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const java = fs.readFileSync('android-src/eg/rafeeq/app/PrayerWidgetProvider.java', 'utf8')
const widgets = fs.readFileSync('src/utils/widgets.js', 'utf8')

test('prayer widget clock and countdown come from the system, not from a stored string', () => {
  assert.match(java, /setChronometerCountDown\(cdId, true\)/)
  assert.match(java, /SystemClock\.elapsedRealtime\(\) \+ Math\.max\(0, cdTarget - System\.currentTimeMillis\(\)\)/)
  assert.match(fs.readFileSync('android-src/res/layout/wg_prayer_full.xml', 'utf8'), /TextClock/)
})

test('prayer widget refresh is Doze-safe and never crashes without exact-alarm permission', () => {
  assert.match(java, /setExactAndAllowWhileIdle/)
  assert.match(java, /canScheduleExactAlarms\(\)/)
  assert.match(java, /catch \(SecurityException e\) \{ alarms\.setAndAllowWhileIdle/)
})

test('prayer widget weather cache: 30 min refresh, hidden after 3 h, keyed by coordinates', () => {
  assert.match(java, /WEATHER_TTL_MS = 30 \* 60 \* 1000L/)
  assert.match(java, /WEATHER_MAX_AGE_MS = 3 \* 60 \* 60 \* 1000L/)
  assert.match(java, /lat\.equals\(sp\.getString\("wxLat", ""\)\)/)
})

test('widget snapshot sends weather coordinates and all five prayer times to the native side', () => {
  for (const k of ['weatherLat', 'weatherLng', 'prayerFajr', 'prayerDhuhr', 'prayerAsr', 'prayerMaghrib', 'prayerIsha', 'prayerCalendar', 'prayerTimezone']) {
    assert.ok(widgets.includes(k), k)
  }
})
