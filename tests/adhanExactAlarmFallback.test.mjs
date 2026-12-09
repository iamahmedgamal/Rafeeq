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

test('the native side turns an adhan into the ordinary alert when it cannot play on time', () => {
  const scheduler = read('android-src/eg/rafeeq/app/AdhanScheduler.java')
  assert.match(scheduler, /static boolean exactAllowed\(Context c\)/)
  assert.match(scheduler, /canScheduleExactAlarms\(\)/)
  assert.match(scheduler, /AdhanSchedule\.playsRecording\(exactAllowed\(c\), ev\.optString\("kind"\)\)/)
  assert.match(read('android-src/eg/rafeeq/app/AdhanBridgePlugin.java'), /out\.put\("exact", AdhanScheduler\.exactAllowed/)
})

test('a withdrawn exemption re-plans the moment Android says so, even with the app closed', () => {
  const receiver = read('android-src/eg/rafeeq/app/AdhanPermissionReceiver.java')
  assert.match(receiver, /extends BroadcastReceiver/)
  assert.match(receiver, /AdhanScheduler\.replan\(context\)/)
  assert.match(read('android-src/eg/rafeeq/app/AdhanScheduler.java'), /static void replan\(Context c\) \{\s*arm\(c\);\s*\}/)
  for (const file of ['scripts/prepare-android-project.sh', '.github/workflows/android-apk.yml']) {
    const text = read(file)
    assert.match(text, /eg\.rafeeq\.app\.AdhanPermissionReceiver/)
    assert.match(text, /android\.app\.action\.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED/)
  }
})

test('a dua is never offered as the sound of a prayer', async () => {
  const { ADHAN_SOUNDS, adhanSoundAppliesTo, adhanSoundForPrayer, sanitizeAdhanChoice } = await import('../src/utils/notificationPrefs.js')
  const dua = ADHAN_SOUNDS.find(s => s.id === 'dua_after_adhan')
  assert.ok(dua, 'the recording is still in the catalogue')
  assert.equal(dua.afterOnly, true)
  for (const prayer of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
    assert.equal(adhanSoundAppliesTo(dua, prayer), false, 'the dua must not be offered for ' + prayer)
  }
  assert.equal(adhanSoundForPrayer({ adhanSound: 'dua_after_adhan' }, 'Fajr'), null)
  assert.equal(sanitizeAdhanChoice({ sound: 'dua_after_adhan' }).sound, 'none')
  assert.match(read('src/components/AdhanPicker.jsx'), /const forAll = available\.filter\(s => s\.prayers === 'all' && !s\.afterOnly\)/)
})
