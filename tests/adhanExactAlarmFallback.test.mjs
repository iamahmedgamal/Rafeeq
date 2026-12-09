// The path that used to fail silently: an adhan is chosen, Android withholds the exact-alarm exemption, and
// nothing tells the person why no recording plays. The rule is that a prayer must always reach them, so the
// ordinary notification stays for that prayer and the native side arms no adhan at all.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(root, p), 'utf8')

test('without the exact-alarm exemption the plan carries no adhan', async () => {
  const { buildAdhanPlan } = await import('../src/utils/adhanPlan.js')
  const prefs = { prayers: { Fajr: 'adhan', Dhuhr: 'adhan' }, adhanSound: 'ahmed_al_imadi' }
  const days = [{ dateKey: '2026-12-10', timezone: 'Africa/Cairo', timings: { Fajr: '05:12', Dhuhr: '11:58', Asr: '14:40', Maghrib: '16:58', Isha: '18:28' } }]
  const covered = buildAdhanPlan({ prefs, days, now: new Date('2026-12-09T12:00:00Z'), coveredUntil: 0, allowAdhan: true })
  const coveredEvents = covered.events || covered
  assert.ok(coveredEvents.some(e => e.kind === 'adhan'), 'with the exemption the adhan is in the plan')
  const denied = buildAdhanPlan({ prefs, days, now: new Date('2026-12-09T12:00:00Z'), coveredUntil: 0, allowAdhan: false })
  const deniedEvents = denied.events || denied
  assert.equal(deniedEvents.filter(e => e.kind === 'adhan').length, 0, 'denied: no adhan is armed')
  assert.ok(deniedEvents.every(e => e.kind !== 'adhan'))
})

test('the notification is only skipped when the native side says it can play on the minute', () => {
  const src = read('src/utils/notificationPrefs.js')
  assert.match(src, /let canCover=false/)
  assert.match(src, /adhanCapabilityReader/)
  assert.match(src, /if\(mode==='adhan'&&adhanSoundForPrayer\(prefs,k\)&&canCover\)continue/)
  assert.match(src, /adhanPlanWriter\(\{prefs,days,coveredUntil,allowAdhan:canCover\}\)/)
})

test('the app wires the capability reader and the picker says what happened', () => {
  assert.match(read('src/main.jsx'), /setAdhanCapabilityReader\(refreshAdhanCapability\)/)
  const picker = read('src/components/AdhanPicker.jsx')
  assert.match(picker, /refreshAdhanCapability/)
  assert.match(picker, /تنبيه الصلاة العادي/)
  assert.match(read('src/utils/adhanPlan.js'), /export function adhanExactAllowed/)
})

test('the native side refuses to arm an adhan it cannot fire on time', () => {
  const scheduler = read('android-src/eg/rafeeq/app/AdhanScheduler.java')
  assert.match(scheduler, /static boolean exactAllowed\(Context c\)/)
  assert.match(scheduler, /canScheduleExactAlarms\(\)/)
  assert.match(scheduler, /if \(!exact && "adhan"\.equals\(ev\.optString\("kind"\)\)\) continue;/)
  assert.match(read('android-src/eg/rafeeq/app/AdhanBridgePlugin.java'), /out\.put\("exact", AdhanScheduler\.exactAllowed/)
})
