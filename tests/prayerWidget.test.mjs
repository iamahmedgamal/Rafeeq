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

test('prayer widget self-sustains with zero app opens: boundary roll, midnight roll, reboot/update restore, native calendar top-up', () => {
  assert.match(java, /Math\.min\(target\.getTimeInMillis\(\) \+ 1000, now \+ interval\)/)
  assert.match(java, /midnight\.set\(Calendar\.SECOND, 2\)/)
  assert.match(java, /ACTION_BOOT_COMPLETED\.equals\(action\) \|\| Intent\.ACTION_MY_PACKAGE_REPLACED/)
  assert.match(java, /topUpCalendar\(app\)/)
  assert.match(java, /api\.aladhan\.com\/v1\/calendar\?month=/)
  assert.ok(!/calendar\?method=5/.test(java), 'widget top-up must not pin the Egyptian method for everyone')
  // The widget must hand the provider the coordinates it is asking about, so the country's method can be chosen.
  assert.match(java, /calendar\?month=.*&latitude=" \+ lat \+ "&longitude=" \+ lng/)
  const wf = fs.readFileSync('.github/workflows/android-apk.yml', 'utf8')
  assert.match(wf, /BOOT_COMPLETED" \/><action android:name="android.intent.action.MY_PACKAGE_REPLACED/)
  assert.ok(widgets.includes('prayerLat') && fs.readFileSync('android-src/eg/rafeeq/app/WidgetBridgePlugin.java', 'utf8').includes('"prayerLat"'))
})

test('widget snapshot never invents a Cairo zone or Cairo weather for an unknown place', () => {
  assert.ok(!/prayerTimezone = cached\?timezone:''/.test(widgets), 'no empty zone while the calendar already knows one')
  assert.match(widgets, /prayerTimezone = cached\?\.timezone \|\| \(Array\.isArray\(days\)/)
  assert.ok(!/PRAYER_CITY_COORDS\.Cairo/.test(widgets), 'no hardcoded Cairo coordinate fallback')
  assert.match(widgets, /const c=PRAYER_CITY_COORDS\[prayerCityPreference\(\)\];if\(c\)/)
})

test('the meridiem is set apart from the digits, so «ص» and «م» are not the same smudge', () => {
  assert.match(java, /private static CharSequence timeWithMeridiem\(String time12, String meridiemColor\)/)
  assert.match(java, /new RelativeSizeSpan\(1\.15f\)/)
  assert.match(java, /"\\u2009"/)
  assert.match(java, /setTextViewText\(WidgetUi\.id\(context, "wp_time"\), timeWithMeridiem\(nextTime, "#F4B942"\)\)/)
  assert.match(java, /timeWithMeridiem\(WidgetUi\.time12\(prayers\[k\]\[1\]\), on \? "#06201B" : "#5FD3B6"\)/)
})
