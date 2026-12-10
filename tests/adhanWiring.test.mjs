import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The wiring between the pieces: an adhan is not scheduled twice, the plan is handed over from one place, and the
// Android side that plays it is declared where the build looks for it. Each of these is a line somebody could delete
// without a single behaviour test falling, so each is pinned here.

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const prefs = read('src/utils/notificationPrefs.js')
const service = read('android-src/eg/rafeeq/app/RafeeqAudioService.java')
const scheduler = read('android-src/eg/rafeeq/app/AdhanScheduler.java')
const plugin = read('android-src/eg/rafeeq/app/AdhanBridgePlugin.java')
const prepare = read('scripts/prepare-android-project.sh')
const workflow = read('.github/workflows/android-apk.yml')
const main = read('src/main.jsx')
const sync = read('src/utils/userSync.js')
const picker = read('src/components/AdhanPicker.jsx')

test('a prayer that plays an adhan is not also scheduled as a notification', () => {
  // ...and only when the native side has confirmed it can play on the minute (tests/adhanExactAlarmFallback)
  assert.match(prefs, /if\(mode==='adhan'&&adhanSoundForPrayer\(prefs,k\)&&canCover\)continue/)
  // and the plan is written after the schedule, from the same prefs
  assert.match(prefs, /if\(adhanPlanWriter\)await adhanPlanWriter\(\{prefs,days,coveredUntil,allowAdhan:canCover\}\)/)
  assert.match(prefs, /coveredUntil=Math\.max\(coveredUntil,at\.getTime\(\)\)/)
})

test('the plan writer is handed over once, from the app entry', () => {
  assert.match(main, /setAdhanPlanWriter\(writeAdhanPlan\)/)
  // The module is loaded on idle, not imported at the top: a static import here put the whole notification-prefs
  // module inside the entry chunk (+49% on first load), so the wiring is deferred and the writer stays a no-op
  // until it lands.
  assert.match(main, /import\('\.\/utils\/notificationPrefs'\)/)
  // The capability reader travels with it: an adhan may only stand in for the notification when Android will
  // wake the app on the minute.
  assert.match(main, /setAdhanCapabilityReader\(refreshAdhanCapability\)/)
})

test('the chosen adhan is the only notification setting the account carries', () => {
  assert.match(sync, /key: 'rfq_adhan_sound_v1', collection: 'budgets', kind: 'adhan-sound'/)
  assert.match(sync, /'adhan-sound',/)
  // The device-only list is unchanged in spirit: the notification prefs themselves are still not in it.
  assert.doesNotMatch(sync, /key: 'rfq_notif_prefs'/)
})

test('the adhan plays in the audio service with a stop action and a lock-screen card', () => {
  assert.match(service, /public static final String ACT_ADHAN = "eg\.rafeeq\.app\.ADHAN_PLAY"/)
  assert.match(service, /private void startAdhan\(Intent intent\)/)
  assert.match(service, /"إيقاف الأذان", stopPi/)
  assert.match(service, /setActions\(PlaybackState\.ACTION_STOP\)/)
  assert.match(service, /public static final String CH_ADHAN = "rafeeq_adhan_playback"/)
  // A recording on this device is not fetched over HTTP.
  assert.match(service, /android\.resource:\/\/" \+ getPackageName\(\) \+ "\/raw\/"/)
})

test('the alarms that fire with the app closed are armed, re-armed and restored after a reboot', () => {
  assert.match(scheduler, /setExactAndAllowWhileIdle\(AlarmManager\.RTC_WAKEUP, at, pi\)/)
  assert.match(scheduler, /static int arm\(Context c\)/)
  const receiver = read('android-src/eg/rafeeq/app/AdhanAlarmReceiver.java')
  assert.match(receiver, /Intent\.ACTION_BOOT_COMPLETED\.equals\(action\)/)
  assert.match(receiver, /AdhanScheduler\.fire\(context, intent\.getLongExtra\("at", 0L\)\)/)
  // A plan that has run out is what the daily top-up exists for.
  assert.match(scheduler, /static void armTopUp\(Context c, AlarmManager am, long now\)/)
})

test('the build declares the receiver, registers the plugin and copies the recordings', () => {
  for (const file of [prepare, workflow]) {
    assert.match(file, /<receiver android:name="eg\.rafeeq\.app\.AdhanAlarmReceiver"/)
    assert.match(file, /registerPlugin\(AdhanBridgePlugin\.class\);/)
    assert.match(file, /for f in public\/audio\/adhan\/\*\.ogg; do/)
    assert.match(file, /<receiver android:name="eg\.rafeeq\.app\.HijriWidgetProvider"/)
    assert.match(file, /<receiver android:name="eg\.rafeeq\.app\.TasbihWidgetProvider"/)
    assert.match(file, /<receiver android:name="eg\.rafeeq\.app\.RamadanWidgetProvider"/)
  }
  assert.match(plugin, /@CapacitorPlugin\(name = "AdhanBridge"\)/)
  assert.match(plugin, /MessageDigest\.getInstance\("SHA-256"\)/)
})

test('the picker previews a sample and can always stop it', () => {
  assert.match(picker, /const PREVIEW_SECONDS = 10/)
  assert.match(picker, /previewAdhanSound\('cairo_abdulbasit', 'voice', .*adhanSoundUrl\(sound\), PREVIEW_SECONDS\)/)
  assert.match(picker, /stopAdhanPreview\(\)/)
  assert.match(picker, /stopNativeAdhanPreview\(\)/)
})
