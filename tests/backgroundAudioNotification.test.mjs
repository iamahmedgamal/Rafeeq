import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Background playback, pinned. Ahmed's report (08/12/2026): the playback notification blinked on and off,
// the sound cut, and locking the screen ended the recitation. Three causes are guarded here, one test each:
// the page stopped the recitation when the app left the foreground; every ayah change tore the foreground
// service down and posted a new notification; and two media sessions (the service's and the plugin's) meant
// two notifications fighting over the lock screen. The fix moves all of it into RafeeqAudioService: one
// notification, one session, and a queue the service advances on its own with no page running.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const worship = read('src/components/Worship.jsx')
const player = read('src/utils/quranPlayer.js')
const plugin = read('android-src/eg/rafeeq/app/MediaNotifPlugin.java')
const service = read('android-src/eg/rafeeq/app/RafeeqAudioService.java')

test('locking the screen or leaving the app does not stop the recitation', () => {
  // The old effect stopped the recitation on visibilitychange and on appStateChange {isActive:false}, which
  // is exactly what the phone reports when the screen locks.
  assert.doesNotMatch(worship, /stopOnHide/)
  assert.doesNotMatch(worship, /App\.addListener\('appStateChange', \(\{ isActive \}\) => \{ if \(!isActive\) stopAudioRef/)
  assert.doesNotMatch(player, /visibilityState === 'hidden'\)\s*stopRecitation/)
})

test('one notification owner: the service, never the page', () => {
  // The page used to post its own copy through MediaNotifPlugin.show (a second notification in a second
  // channel) or through LocalNotifications on the service's own id, so the shade could show it twice.
  assert.doesNotMatch(worship, /mn\.show\s*\(/)
  assert.doesNotMatch(worship, /mn\.hide/)
  assert.doesNotMatch(worship, /LocalNotifications\.schedule\(/)
  // Only the live stream is started from the page; a recitation is handed over as a queue by quranPlayer.
  assert.match(worship, /if \(streamUrl && mn\.playUrl\) await mn\.playUrl/)
  assert.match(player, /await mn\.playUrl\(\{[\s\S]{0,400}queue: list/)
  // One session in the app, and it is the service's.
  assert.doesNotMatch(plugin, /new MediaSession/)
  assert.match(service, /mediaSession = new MediaSession\(this, "RafeeqMediaSession"\)/)
  // Two ids that cannot overwrite each other: the service's notification, and the fallback for a phone where
  // the service could not start at all.
  assert.match(service, /public static final int NOTIF_ID = 9901;/)
  assert.match(plugin, /private static final int NOTIF_ID = 9903;/)
})

test('the notification carries previous, play-pause, next and stop', () => {
  assert.match(service, /android\.R\.drawable\.ic_media_previous, "السابق", prevPi/)
  assert.match(service, /android\.R\.drawable\.ic_media_next, "التالي", nextPi/)
  assert.match(service, /setShowActionsInCompactView\(liveStream \? new int\[\]\{0, 1\} : new int\[\]\{0, 1, 2\}\)/)
  // The lock screen's buttons come from the session, so they are declared there too, not only in the shade.
  assert.match(service, /PlaybackState\.ACTION_SKIP_TO_NEXT \| PlaybackState\.ACTION_SKIP_TO_PREVIOUS/)
  assert.match(service, /public void onSkipToNext\(\) \{ handler\.post\(\(\) -> skipTo\(1\)\); \}/)
  assert.match(service, /public void onSkipToPrevious\(\) \{ handler\.post\(\(\) -> skipTo\(-1\)\); \}/)
  assert.match(player, /export function pauseRecitation/)
  assert.match(player, /export function resumeRecitation/)
})

test('the queue advances inside the service, so the shade works with the screen off', () => {
  assert.match(service, /if \(queueIndex \+ 1 < queue\.size\(\)\) \{ playQueueItem\(queueIndex \+ 1\); return; \}/)
  assert.match(service, /private void skipTo\(int delta\)/)
  assert.match(service, /if \(ACT_NEXT\.equals\(action\)\) \{ skipTo\(1\); return START_STICKY; \}/)
  assert.match(service, /if \(ACT_PREV\.equals\(action\)\) \{ skipTo\(-1\); return START_STICKY; \}/)
  // The page hands over the rest of the page's ayahs, and the surahs from here on for the listening screen.
  assert.match(worship, /queue: mode === 'page' \? ayahQueueFrom\(idx\) : \[\]/)
  assert.match(worship, /queue:surahQueue\(n,r\)/)
  assert.match(worship, /queue: surahQueue\(sNum, reciter\)/)
})

test('starting the next ayah does not tear the foreground service down', () => {
  // playRecitation used to begin with stopRecitation(), which stopped the service and removed its
  // notification, and only then asked for the next track: a visible blink and an audible gap every ayah.
  const native = player.slice(player.indexOf('export async function playRecitation'), player.indexOf('export function resumeRecitation'))
  assert.match(native, /mn\.playUrl/)
  assert.doesNotMatch(native, /stopRecitation\(\)/)
  assert.doesNotMatch(native, /stopNative/)
})

test('the notification goes away with the sound', () => {
  const shutdown = service.slice(service.indexOf('private void shutdownService()'), service.indexOf('private void publishPlayback'))
  assert.match(shutdown, /stopForeground\(true\)/)
  assert.match(shutdown, /stopSelf\(\)/)
  // Stopping from the app asks the service to stop, so the notification is removed by the owner of the sound
  // instead of being left for the shade to clean up after a killed service.
  assert.match(plugin, /ctx\.startService\(new Intent\(ctx, RafeeqAudioService\.class\)\.setAction\(RafeeqAudioService\.ACT_STOP\)\)/)
  assert.doesNotMatch(plugin, /ctx\.stopService\(/)
  // And a paused notification, which can be swiped away, stops the sound when it is dismissed.
  assert.match(service, /b\.setDeleteIntent\(stopPi\)/)
})

test('swiping the app out of recents keeps playing; the notification is the control', () => {
  const task = service.slice(service.indexOf('public void onTaskRemoved'), service.indexOf('public IBinder onBind'))
  assert.doesNotMatch(task, /shutdownService\(\)/)
  assert.doesNotMatch(task, /stopSelf\(\)/)
})
