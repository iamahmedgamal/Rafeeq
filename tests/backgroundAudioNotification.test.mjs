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
  assert.match(worship, /const queue = mode === 'page' \? ayahQueueFrom\(idx, map\) : \[\]/)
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

test('the reader keeps the queue three pages ahead, fetched while the app is still in the foreground', () => {
  // Stopping at the end of the page was the remaining visible limit: the queue now reaches past it, and the
  // pages after it are fetched and cached before the screen goes off, not at the moment it is needed.
  assert.match(worship, /readerTopPageRef\.current < readerBasePageRef\.current \+ 3/)
  assert.match(worship, /const meta = await ensurePageMeta\(nextPage\)\.catch\(\(\) => null\)/)
  assert.match(worship, /appendRecitationQueue\(items\)/)
  assert.match(worship, /topUpReaderQueue\(\)\.catch/)
  // The service extends a queue that is already playing, without touching what is audible.
  assert.match(service, /public static final String ACT_QUEUE_APPEND/)
  assert.match(service, /if \(ACT_QUEUE_APPEND\.equals\(action\)\) \{ appendQueue\(intent\); return START_STICKY; \}/)
  assert.match(service, /private void appendQueue\(Intent intent\) \{\s*\n\s*\/\/ Nothing to extend while the radio is on/)
  assert.match(plugin, /public void appendQueue\(PluginCall call\)/)
  assert.match(player, /export function appendRecitationQueue/)
  // And the page follows the entry the service reports to the right page and ayah, even one it never started.
  assert.match(worship, /const entry = readerQueueMapRef\.current\[index\]/)
  assert.match(worship, /if \(entry\) \{ setPage\(entry\.page\); setActiveAyahIdx\(entry\.idx\) \}/)
})

test('the radio and a recitation cannot fight over the service', () => {
  // Whichever was asked for last wins, inside one service, and the page is told which: a radio taking over
  // reports the recitation as stopped, and a recitation taking over reports the radio as idle.
  assert.match(service, /if \(liveStream && hadRecitation\) \{[\s\S]{0,260}publishPlayback\("stopped"\);/)
  assert.match(service, /publishRadio\(liveStream \? "loading" : "idle"\);/)
  // Starting a recitation no longer stops the service first, so the radio is replaced rather than torn down.
  assert.doesNotMatch(worship, /const stopRadio = \(\) => \{ radioRef\.current\?\.pause\(\); setRadioOn\(false\); syncMediaPlaybackNotif\(false\) \}/)
  assert.match(worship, /const stopRadio = \(\) => \{ radioRef\.current\?\.pause\(\); radioWebPaused\.current = false; setRadioOn\(false\) \}/)
  // And the reader stops showing a recitation as playing once the radio is the thing on.
  assert.match(worship, /if \(state === 'playing' \|\| state === 'loading'\) \{\s*\n\s*playingModeRef\.current = null\s*\n\s*setPlayingAudio\(false\)/)
})

test('the next ayah is prepared while this one plays, and every failure falls back', () => {
  // The audible gap was a fresh MediaPlayer per ayah. The successor is now prepared in advance and handed to the
  // platform, which starts it at the end of the current track.
  assert.match(service, /current\.setNextMediaPlayer\(mp\)/)
  const arm = service.slice(service.indexOf('private void armNext()'), service.indexOf('private boolean rotateToArmed()'))
  assert.match(arm, /try \{\s*\n\s*current\.setNextMediaPlayer\(mp\);/, 'the hand-over is guarded')
  assert.match(arm, /catch \(Exception e\) \{[\s\S]{0,240}armedNext = null; armedIndex = -1;/, 'a refused hand-over is dropped')
  assert.match(arm, /armed\.setOnErrorListener[\s\S]{0,200}armedNext = null; armedIndex = -1;/, 'a successor that cannot load is dropped')
  // The old path still exists and is what runs when no successor is armed.
  const completion = service.slice(service.indexOf('player.setOnCompletionListener'), service.indexOf('trace("mp_start")'))
  assert.ok(completion.indexOf('rotateToArmed()') < completion.indexOf('playQueueItem(queueIndex + 1)'), 'the armed successor wins, the plain start is the fallback')
  // Nothing is left holding a released player.
  const release = service.slice(service.indexOf('private void releasePlayer()'), service.indexOf('private void shutdownService()'))
  assert.match(release, /releaseArmedNext\(\);/)
})

test('a queue entry that cannot be played is skipped, not the whole recitation', () => {
  // An ayah or surah whose sources all fail used to walk the service into its retry limit and shut the
  // recitation down. A queue entry now hands over to the next entry; retrying the same URL stays for the live
  // stream, which has no next entry to move to.
  const failure = service.slice(service.indexOf('private void handleStreamFailure()'), service.indexOf('private ArrayList<QueueItem> readQueueItems'))
  assert.match(failure, /boolean fromQueue = !liveStream && !queue\.isEmpty\(\);/)
  const queueBranch = failure.slice(failure.indexOf('} else if (fromQueue) {'), failure.indexOf('} else if (retryCount++'))
  assert.match(queueBranch, /if \(queueIndex \+ 1 < queue\.size\(\)\) \{ playQueueItem\(queueIndex \+ 1\); return; \}/)
  assert.ok(queueBranch.indexOf('playQueueItem(queueIndex + 1)') < queueBranch.indexOf('shutdownService()'), 'the next entry is tried before the recitation ends')
  assert.match(failure, /retryCount\+\+ >= \(liveStream \? 8 : 2\)/)
})

test('every surah in the queue carries a second host, like the ayah queue', () => {
  // The ayah queue had two sources per ayah; the surah queue had none, so one failing host ended a whole surah.
  const worshipData = read('src/data/worship.js')
  const reciters = [...worshipData.matchAll(/'ar\.[a-z]+': 'https:\/\/server/g)].length
  const mirrors = [...worshipData.matchAll(/'ar\.[a-z]+': 'https:\/\/cdn\.mp3quran\.net/g)].length
  assert.ok(reciters >= 8, 'the reciter list is read')
  assert.equal(mirrors, reciters, `every reciter needs a mirror host (${mirrors}/${reciters})`)
  assert.match(worshipData, /export function surahAudioUrls\(reciterId, surahNum\)/)
  assert.match(worship, /const \[url, \.\.\.alternatives\] = surahAudioUrls\(reciterId, n\)/)
  assert.doesNotMatch(worship, /title: `سورة \$\{name\}`, alternatives: \[\] \}/)
})

test('reopening the app shows the recitation that never stopped instead of starting it again', () => {
  // The page kept no memory of the service across a restart, so it showed the recitation as stopped and the
  // next tap started a fresh queue over the one that was still playing.
  assert.match(plugin, /public void getPlaybackState\(PluginCall call\)/)
  for (const field of ['state', 'title', 'url', 'index', 'queueLength']) {
    assert.match(plugin, new RegExp(`out\\.put\\("${field}"`), `getPlaybackState must return ${field}`)
  }
  assert.match(service, /public void fillPlaybackSnapshot\(org\.json\.JSONObject out\)/)
  assert.match(service, /instance = this;/)
  assert.match(service, /instance = null;/)
  assert.match(player, /export async function syncWithService\(\)/)
  // Worship reads it on mount too, and uses the queue it gets back to put the reader where the recitation is.
  assert.match(worship, /syncWithService\(\)\.then\(st =>/)
  // A play request for the track the service is already on adopts that state instead of restarting the queue.
  assert.match(player, /live\.url === list\[0\]\.url/)
})

test('the app reads the playing recitation at startup, not only inside Worship', () => {
  // A recitation the service kept playing must be visible on whatever tab the app opens on, so the state is read
  // by the app itself, and again whenever the page becomes visible: broadcasts sent while the WebView was paused
  // are gone.
  const app = read('src/App.jsx')
  assert.match(app, /import \{ syncWithService \} from '\.\/utils\/quranPlayer'/)
  assert.match(app, /useEffect\(\(\)=>\{syncWithService\(\)\},\[\]\)/)
  assert.match(player, /visibilitychange[\s\S]{0,140}syncWithService\(\)/)
})

test('the reader puts the ayah highlight back when the app is reopened', () => {
  // The service used to hand back only a title and an index, so after a reload the mushaf stood still while the
  // sound went on from the notification. Every queue entry now carries the page and ayah it was queued for, the
  // service returns the whole queue, and the reader rebuilds its map from it.
  assert.match(service, /public final String meta;/)
  assert.match(service, /out\.put\("queue", entries\);/)
  assert.match(service, /\.putExtra\("meta", currentMeta\(\)\)/)
  assert.match(plugin, /new RafeeqAudioService\.QueueItem\(itemUrl, item\.optString\("title", ""\), alts, item\.optString\("meta", ""\)\)/)
  assert.match(worship, /meta: JSON\.stringify\(\{ page, idx: start \+ i \}\)/)
  assert.match(worship, /meta: JSON\.stringify\(\{ page: pNum, idx: i \}\)/)
  assert.match(worship, /readerQueueMapRef\.current = map/)
  assert.match(worship, /setPage\(map\[at\]\.page\)/)
  assert.match(worship, /setRecitationHandlers\(\{/)
  assert.match(player, /export function setRecitationHandlers/)
  // A surah queue carries no page identity, so the reader is left alone rather than pointed at the wrong ayah.
  assert.match(worship, /if \(!map\.length \|\| map\.some\(entry => !entry\)\) return/)
})
