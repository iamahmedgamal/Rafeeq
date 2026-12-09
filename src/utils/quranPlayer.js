import { surahAyahQueue } from '../data/worship.js'
// One recitation player for the whole app.
//
// Before this file there were two: the listening screen owned an <audio> element and the mushaf
// reader owned another, so a recitation started on one screen was invisible on the other and the
// only way to stop it was to leave the app. This module owns the single player and its state, and
// both screens read from it, so what is playing stays true wherever the person goes.
//
// On the phone the sound, the media session and the notification all belong to RafeeqAudioService,
// through the MediaNotif plugin. The page hands the service a queue (the rest of the page's ayahs, or
// the surahs from here on) and then only mirrors what the service reports: which entry is playing and
// what to show. That split is what keeps a recitation going with the screen off, where the WebView's
// JavaScript is paused, and it is why the notification never has to be posted from here.
//
// In a browser the same calls fall back to one HTMLAudioElement plus the Media Session API.
//
// The radio is not part of this player: it is a live stream with its own start/stop/failure path.

const NATIVE = () => {
  try { return typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() } catch { return false }
}
const mediaNotif = () => {
  try { return NATIVE() ? window.Capacitor?.Plugins?.MediaNotif || null : null } catch { return null }
}

// On Android 13 and 14 a denied notification permission hides the playback notification, and the lock screen's
// controls are drawn from that notification: the sound still plays, so the only place left to stop it is the app.
// The permission is asked for at the moment the person asks to listen, and the answer never stands between them and
// the recitation: a refusal or a bridge that does not answer still lets the sound start.
export async function ensurePlaybackNotification() {
  try {
    if (!NATIVE()) return true
    const ln = window.Capacitor?.Plugins?.LocalNotifications
    if (!ln?.checkPermissions || !ln?.requestPermissions) return true
    const now = await ln.checkPermissions()
    if (now?.display === 'granted') return true
    // 'prompt' has never been asked; 'prompt-with-rationale' was declined once and can still be asked again.
    if (now?.display !== 'prompt' && now?.display !== 'prompt-with-rationale') return false
    const asked = await ln.requestPermissions()
    return asked?.display === 'granted'
  } catch {
    return false
  }
}

// What the service reports it is doing right now. The service outlives the WebView, so a page that has just
// started has no other way to know that a recitation is already playing.
async function serviceState() {
  const mn = mediaNotif()
  if (!mn?.getPlaybackState) return null
  try { return await mn.getPlaybackState() } catch { return null }
}

let audio = null
let listening = false
let current = { url: '', title: '', artist: '', alternatives: [], queue: [], source: '', meta: null, onEnded: null, onTrack: null }
let playing = false
let starting = false
// Paused, not stopped: the audio element keeps its position, so resuming a surah does not go back to its first
// file (and does not replay the isti'adha and basmala that sit at the start of it).
let paused = false
const listeners = new Set()

export function playerState() {
  return { playing, starting, paused, ...current }
}

function emit() {
  const snapshot = playerState()
  listeners.forEach(fn => { try { fn(snapshot) } catch {} })
}

export function subscribePlayer(fn) {
  if (typeof fn !== 'function') return () => {}
  listeners.add(fn)
  try { fn(playerState()) } catch {}
  return () => { listeners.delete(fn) }
}

function webAudio() {
  if (audio) return audio
  if (typeof document === 'undefined') return null
  audio = document.createElement('audio')
  audio.preload = 'none'
  audio.setAttribute('playsinline', '')
  audio.addEventListener('ended', () => { const done = current.onEnded; playing = false; paused = false; emit(); try { done?.() } catch {} })
  audio.addEventListener('pause', () => { if (playing && !audio.ended) { playing = false; emit() } })
  audio.addEventListener('playing', () => { playing = true; starting = false; paused = false; emit() })
  return audio
}

function stopWebAudio() {
  if (!audio) return
  try { audio.pause(); audio.removeAttribute('src'); audio.load() } catch {}
}

// Everything the service reports lands here: the state it is in, the title to show, and the queue entry it is
// on. The page never decides that a track ended or started on its own.
function handleNativeAction(ev) {
  const action = ev?.action
  if (action === 'playing') {
    playing = true
    starting = false
    paused = false
    const index = typeof ev?.index === 'number' ? ev.index : -1
    const item = index >= 0 ? current.queue[index] : null
    if (item) current = { ...current, url: item.url, title: item.title || current.title }
    else if (ev?.title) current = { ...current, title: ev.title }
    emit()
    if (index >= 0) { try { current.onTrack?.({ index, title: ev?.title || current.title }) } catch {} }
    return
  }
  if (action === 'paused') { playing = false; starting = false; paused = true; emit(); return }
  if (action === 'stopped') { playing = false; starting = false; paused = false; emit(); return }
  if (action === 'ended') {
    // The queue ran out: the next ayah or surah is now the page's call (a new page, a new queue).
    const done = current.onEnded
    playing = false
    paused = false
    emit()
    try { done?.() } catch {}
    return
  }
  if (action === 'stopQuran' || action === 'stop') { stopRecitation(); return }
}

function listenOnce() {
  if (listening) return
  const mn = mediaNotif()
  if (!mn?.addListener) return
  listening = true
  try {
    Promise.resolve(mn.addListener('mediaAction', ev => handleNativeAction(ev)))
      .catch(() => { listening = false })
  } catch { listening = false }
}

function setWebMediaSession(title, artist) {
  try {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title || 'تلاوة القرآن الكريم',
      artist: artist || 'رفيق',
      album: 'رفيق',
      artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]
    })
    // No 'play' handler on purpose. The media session's play comes from a car, a headset or the system's media card,
    // and a request the phone makes on its own must not start the recitation: the person presses play in the app, and
    // pause/stop from anywhere are always safe because they only ever take sound away.
    navigator.mediaSession.setActionHandler('pause', () => pauseRecitation())
    navigator.mediaSession.setActionHandler('stop', () => stopRecitation())
  } catch {}
}

// A surah whose only host refuses is not the end of the recitation. The same reciter's ayah set is a second source
// on a different host, so the surah continues ayah by ayah from its first ayah instead of stopping; the caller is
// told it happened so the screen can say so. Returns false when this reciter has no ayah set to fall back to.
export async function playSurahByAyahs({ surahNum, reciterId, artist = '', source = '', onEnded = null, onTrack = null } = {}) {
  const queue = surahAyahQueue(surahNum, reciterId)
  if (!queue.length) return false
  const [first, ...rest] = queue
  return playRecitation({
    url: first.url,
    alternatives: first.alternatives,
    title: first.title,
    artist,
    source,
    meta: { surah: Number(surahNum) || 1, reciter: reciterId, byAyahs: true },
    queue: rest,
    onEnded,
    onTrack
  })
}

// queue: the tracks the service may continue through, the one passed as `url` first. Each entry is
// { url, title, alternatives }. An empty queue means this single track and nothing after it.
export async function playRecitation({ url, alternatives = [], title = '', artist = '', source = '', meta = null, onEnded = null, onTrack = null, queue = [] } = {}) {
  if (!url) return false
  const raw = Array.isArray(queue) && queue.length ? queue : [{ url, title, alternatives }]
  const list = raw
    .map(item => ({ url: item?.url || '', title: item?.title || '', alternatives: Array.isArray(item?.alternatives) ? item.alternatives : [], meta: item?.meta || '' }))
    .filter(item => item.url)
  if (!list.length) return false
  // Reopening the app while the service is still on this track must not cut it: take over the state it reports
  // instead of handing over a queue that starts the same track again from the beginning.
  const live = await serviceState()
  if (live && live.url && live.url === list[0].url && (live.state === 'playing' || live.state === 'loading' || live.state === 'paused')) {
    current = { url: list[0].url, title: list[0].title || title, artist, alternatives, queue: list, source: source || live.source || '', meta, onEnded, onTrack, serviceIndex: typeof live.index === 'number' ? live.index : -1, serviceQueueLength: typeof live.queueLength === 'number' ? live.queueLength : 0 }
    listenOnce()
    playing = live.state !== 'paused'
    paused = live.state === 'paused'
    starting = live.state === 'loading'
    emit()
    if (live.state === 'paused') resumeRecitation()
    return true
  }
  current = { url: list[0].url, title: list[0].title || title, artist, alternatives, queue: list, source, meta, onEnded, onTrack }
  starting = true
  playing = false
  paused = false
  emit()
  listenOnce()

  const mn = mediaNotif()
  if (mn?.playUrl) {
    // The notification is the only control once the screen is off, so its permission is asked for here, in the call
    // that starts the sound, and the answer is not allowed to block it.
    await ensurePlaybackNotification()
    try {
      // No stop first. The service is told to play this queue, so its one notification is updated in place
      // instead of being removed and posted again between ayahs, which is what made it blink and left a gap.
      await mn.playUrl({
        url: current.url,
        title: current.title || 'تلاوة القرآن الكريم',
        artist: artist || 'رفيق',
        alternatives,
        live: false,
        source,
        queue: list
      })
      starting = false
      playing = true
      emit()
      return true
    } catch {
      starting = false
      playing = false
      emit()
      return false
    }
  }

  const el = webAudio()
  if (!el) { starting = false; emit(); return false }
  stopWebAudio()
  const urls = [url, ...alternatives].filter(Boolean)
  for (const candidate of urls) {
    try {
      el.src = candidate
      await el.play()
      starting = false
      playing = true
      setWebMediaSession(title, artist)
      emit()
      return true
    } catch {}
  }
  starting = false
  playing = false
  emit()
  return false
}

export function resumeRecitation() {
  // Nothing is loaded, so there is nothing to resume. Asking the service anyway makes it start whatever URL it still
  // remembers from earlier in the session, which is sound that no press asked for. A play press goes through
  // playRecitation, which loads the track first.
  if (!current.url) return
  paused = false
  const mn = mediaNotif()
  if (mn?.resumeNative) {
    try { Promise.resolve(mn.resumeNative()).catch(() => {}) } catch {}
    emit()
    return
  }
  if (audio && current.url) audio.play().then(() => { playing = true; emit() }).catch(() => {})
  else emit()
}

export function pauseRecitation() {
  paused = true
  const mn = mediaNotif()
  if (mn?.pauseNative) {
    try { Promise.resolve(mn.pauseNative()).catch(() => {}) } catch {}
    emit()
    return
  }
  if (audio && !audio.paused) { try { audio.pause() } catch {} ; playing = false }
  emit()
}

// Extends the queue the service is already playing, without touching what is audible. The reader uses it to
// stay a few pages ahead while it is still in the foreground, so a locked screen does not stop at the page end.
export function appendRecitationQueue(items) {
  if (!Array.isArray(items) || !items.length) return
  // The same ayah is the same file: an entry the queue already holds is not appended again. Two overlapping page
  // top-ups, or a page sent again after the app was reopened, used to add the same ayahs twice and the recitation
  // repeated them with nothing in the notification to say why.
  const known = new Set((current.queue || []).map(item => item?.url).filter(Boolean))
  const list = []
  for (const item of items) {
    const url = item?.url || ''
    if (!url || known.has(url)) continue
    known.add(url)
    list.push({ url, title: item?.title || '', alternatives: Array.isArray(item?.alternatives) ? item.alternatives : [], meta: item?.meta || '' })
  }
  if (!list.length) return
  current = { ...current, queue: [...current.queue, ...list] }
  const mn = mediaNotif()
  if (!mn?.appendQueue) return
  try { Promise.resolve(mn.appendQueue({ queue: list })).catch(() => {}) } catch {}
}

export function stopRecitation() {
  const mn = mediaNotif()
  try { mn?.stopNative?.().catch?.(() => {}) } catch {}
  stopWebAudio()
  try { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none' } catch {}
  playing = false
  starting = false
  paused = false
  current = { ...current, url: '', queue: [], onEnded: null, onTrack: null }
  emit()
}

// Called when a screen mounts: the service may have been playing the whole time the page was closed, and the
// page has to show that instead of offering to start it again.
export async function syncWithService() {
  const mn = mediaNotif()
  if (!mn?.getPlaybackState) return null
  listenOnce()
  const live = await serviceState()
  if (!live) return null
  const state = live.state || 'idle'
  if (state !== 'playing' && state !== 'loading' && state !== 'paused') return null
  playing = state === 'playing'
  starting = state === 'loading'
  // The queue travels back with the snapshot, so the page can follow an entry the service starts on its own even
  // though this page never queued it.
  const queue = Array.isArray(live.queue)
    ? live.queue.map(item => ({ url: item?.url || '', title: item?.title || '', alternatives: [], meta: typeof item?.meta === 'string' ? item.meta : '' }))
    : current.queue
  if (live.snapshotError) {
    // The service could not build its snapshot: say so out loud instead of looking like nothing is playing.
    try { console.warn('Rafeeq playback snapshot failed:', live.snapshotError) } catch {}
  }
  current = {
    ...current,
    url: live.url || current.url,
    title: live.title || current.title,
    source: live.source || current.source,
    queue,
    serviceIndex: typeof live.index === 'number' ? live.index : -1,
    serviceQueueLength: typeof live.queueLength === 'number' ? live.queueLength : 0
  }
  emit()
  return live
}

// After a reload the player has no page callbacks, so the page that adopts a playing recitation puts its own back:
// this is what keeps the reader following the entries the service starts on its own.
export function setRecitationHandlers({ onEnded = null, onTrack = null } = {}) {
  current = { ...current, onEnded, onTrack }
}

export function isRecitationPlaying() { return playing }

// Coming back to the app is the same question as starting it: what is the service doing now? Broadcasts sent
// while the WebView was paused are gone, so the state is read again whenever the page becomes visible.
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncWithService() })
}
