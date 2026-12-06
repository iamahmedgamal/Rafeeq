import test from 'node:test'
import assert from 'node:assert/strict'
import { dueLiveNotice, inQuietHours, PRAYER_JUST_ARRIVED_MINUTES } from '../src/utils/liveNotices.js'
import { prayerInstant } from '../src/utils/prayerCalendar.js'

const TZ = 'Africa/Cairo'
const timings = { Fajr: '05:10', Dhuhr: '11:55', Asr: '15:05', Maghrib: '16:58', Isha: '18:20' }
const snapshot = { dateKey: '2026-12-06', timezone: TZ, timings, isEgypt: false }
const calendar = [
  { dateKey: '2026-12-06', timezone: TZ, timings, hijri: '25-06-1448' },
  { dateKey: '2026-12-07', timezone: TZ, timings, hijri: '26-06-1448' }
]
const prefs = { prayers: {}, quietHours: { enabled: true, from: '23:00', to: '06:30' } }
// 09:00 in Cairo on the same day, so no prayer has just arrived.
const midMorning = new Date('2026-12-06T07:00:00Z')

test('nothing is shown when nothing is true', () => {
  assert.equal(dueLiveNotice({ now: midMorning, snapshot, calendar, prefs }), null)
})

test('a prayer that has just come in is shown once, with its own key', () => {
  const at = prayerInstant('2026-12-06', timings.Dhuhr, TZ)
  const soon = new Date(at.getTime() + 2 * 60000)
  const n = dueLiveNotice({ now: soon, snapshot, calendar, prefs })
  assert.equal(n.key, 'prayer-2026-12-06-Dhuhr')
  assert.match(n.title, /الظهر/)
  // already shown: not repeated
  assert.equal(dueLiveNotice({ now: soon, snapshot, calendar, prefs, seenKey: n.key }), null)
})

test('a prayer stays quiet once the moment has passed', () => {
  const at = prayerInstant('2026-12-06', timings.Asr, TZ)
  const later = new Date(at.getTime() + (PRAYER_JUST_ARRIVED_MINUTES + 1) * 60000)
  assert.equal(dueLiveNotice({ now: later, snapshot, calendar, prefs }), null)
})

test('a prayer switched off in settings is never announced', () => {
  const at = prayerInstant('2026-12-06', timings.Fajr, TZ)
  const soon = new Date(at.getTime() + 60000)
  assert.equal(dueLiveNotice({ now: soon, snapshot, calendar, prefs: { ...prefs, prayers: { Fajr: 'off' } } }), null)
})

const adhkarTemplates = [{ id: 'adhkar_morning', prayerAnchor: 'Fajr', title: 'أذكار الصباح', body: 'ابدأ يومك بذكر الله.', targetTab: 'worship' }]

test('the adhkar window opens after the prayer and closes again', () => {
  const fajr = prayerInstant('2026-12-06', timings.Fajr, TZ)
  const justAfter = new Date(fajr.getTime() + 22 * 60000)
  const n = dueLiveNotice({ now: justAfter, snapshot, calendar, prefs, templates: adhkarTemplates })
  assert.equal(n.key, 'adhkar-2026-12-06-adhkarMorning')
  assert.equal(n.title, 'أذكار الصباح')
  // Fajr is inside the default quiet hours, and the morning adhkar still show: they follow a prayer the
  // person is already alerted for.
  assert.equal(inQuietHours(justAfter, prefs.quietHours, TZ), true)
  const tooLate = new Date(fajr.getTime() + 120 * 60000)
  assert.equal(dueLiveNotice({ now: tooLate, snapshot, calendar, prefs, templates: adhkarTemplates }), null)
  // with no template configured, nothing is invented
  assert.equal(dueLiveNotice({ now: justAfter, snapshot, calendar, prefs }), null)
})

test('quiet hours cover the night but not the early evening', () => {
  assert.equal(inQuietHours(new Date('2026-12-06T21:30:00Z'), prefs.quietHours, TZ), true)   // 23:30 Cairo
  assert.equal(inQuietHours(new Date('2026-12-06T19:00:00Z'), prefs.quietHours, TZ), false)  // 21:00 Cairo
  assert.equal(inQuietHours(new Date('2026-12-06T03:00:00Z'), prefs.quietHours, TZ), true)   // 05:00 Cairo
  assert.equal(inQuietHours(new Date('2026-12-06T09:00:00Z'), prefs.quietHours, TZ), false)  // 11:00 Cairo
  assert.equal(inQuietHours(new Date('2026-12-06T21:30:00Z'), { enabled: false }, TZ), false)
})

test('a notice is not repeated after the app is reopened, and the next prayer still shows', () => {
  const maghrib = prayerInstant('2026-12-06', timings.Maghrib, TZ)
  const soon = new Date(maghrib.getTime() + 2 * 60000)
  const first = dueLiveNotice({ now: soon, snapshot, calendar, prefs })
  assert.ok(first, 'Maghrib should announce')
  // The app stores the key in rfq_live_notice_seen; reopening a minute later must stay silent.
  const seen = first.key
  assert.equal(dueLiveNotice({ now: new Date(soon.getTime() + 60000), snapshot, calendar, prefs, seenKey: seen }), null)
  // A later prayer is a different key, so it is not silenced by the earlier one.
  const isha = prayerInstant('2026-12-06', timings.Isha, TZ)
  const second = dueLiveNotice({ now: new Date(isha.getTime() + 60000), snapshot, calendar, prefs, seenKey: seen })
  assert.ok(second, 'Isha should announce after Maghrib was already shown')
  assert.notEqual(second.key, first.key)
})

test("yesterday's key does not silence today's prayer", () => {
  const maghrib = prayerInstant('2026-12-06', timings.Maghrib, TZ)
  const soon = new Date(maghrib.getTime() + 2 * 60000)
  const n = dueLiveNotice({ now: soon, snapshot, calendar, prefs, seenKey: 'prayer-2026-12-05-Maghrib' })
  assert.equal(n.key, 'prayer-2026-12-06-Maghrib')
})

test('a prayer switched off stays silent while the one before it still announces', () => {
  const off = { ...prefs, prayers: { Isha: 'off' } }
  const isha = prayerInstant('2026-12-06', timings.Isha, TZ)
  assert.equal(dueLiveNotice({ now: new Date(isha.getTime() + 60000), snapshot, calendar, prefs: off }), null)
  const maghrib = prayerInstant('2026-12-06', timings.Maghrib, TZ)
  assert.ok(dueLiveNotice({ now: new Date(maghrib.getTime() + 60000), snapshot, calendar, prefs: off }))
})
