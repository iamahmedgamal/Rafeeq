// One recitation player for the whole app.
//
// Before this file there were two: the listening screen owned an <audio> element and the mushaf
// reader owned another, so a recitation started on one screen was invisible on the other and the
// only way to stop it was to leave the app. This module owns the single player and its state, and
// both screens read from it, so what is playing stays true wherever the person goes.
//
// On the phone the sound is played by RafeeqAudioService through the MediaNotif plugin, which is
// what posts the ongoing media notification with its Stop action and keeps playing with the screen
// off. In a browser the same calls fall back to one HTMLAudioElement plus the Media Session API.
//
// The radio is not part of this player: it is a live stream with its own start/stop/failure path.

const NATIVE = () => {
  try { return typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() } catch { return false }
}
const mediaNotif = () => {
  try { return NATIVE() ? window.Capacitor?.Plugins?.MediaNotif || null : null } catch { return null }
}

let audio = null
let listening = false
let current = { url: '', title: '', artist: '', alternatives: [], source: '', meta: null, onEnded: null }
let playing = false
let starting = false
const listeners = new Set()

export function playerState() {
  return { playing, starting, ...current }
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
  audio.addEventListener('ended', () => { const done = current.onEnded; playing = false; emit(); try { done?.() } catch {} })
  audio.addEventListener('pause', () => { if (playing && !audio.ended) { playing = false; emit() } })
  audio.addEventListener('playing', () => { playing = true; starting = false; emit() })
  return audio
}

// The notification's Stop button reaches us here: the service stops the sound, and the web player
// stops with it so the two can never disagree about what is playing.
function listenOnce() {
  if (listening) return
  const mn = mediaNotif()
  if (!mn?.addListener) return
  listening = true
  try {
    Promise.resolve(mn.addListener('mediaAction', ev => {
      if (ev?.action === 'ended') { const done = current.onEnded; playing = false; emit(); try { done?.() } catch {} }
      else if (ev?.action === 'stop' || ev?.action === 'pause') { stopRecitation() }
    })).catch(() => { listening = false })
  } catch { listening = false }
}

function setMediaSession(title, artist) {
  try {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title || 'تلاوة القرآن الكريم',
      artist: artist || 'رفيق',
      album: 'رفيق',
      artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]
    })
    navigator.mediaSession.setActionHandler('play', () => resumeRecitation())
    navigator.mediaSession.setActionHandler('pause', () => stopRecitation())
    navigator.mediaSession.setActionHandler('stop', () => stopRecitation())
  } catch {}
}

export async function playRecitation({ url, alternatives = [], title = '', artist = '', source = '', meta = null, onEnded = null } = {}) {
  if (!url) return false
  stopRecitation()
  current = { url, title, artist, alternatives, source, meta, onEnded }
  starting = true
  playing = false
  emit()
  listenOnce()

  const mn = mediaNotif()
  if (mn?.playUrl) {
    try {
      await mn.playUrl({ url, title: title || 'تلاوة القرآن الكريم', artist: artist || 'رفيق', alternatives, live: false })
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
  const urls = [url, ...alternatives].filter(Boolean)
  for (const candidate of urls) {
    try {
      el.src = candidate
      await el.play()
      starting = false
      playing = true
      setMediaSession(title, artist)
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
  const mn = mediaNotif()
  if (mn?.pauseNative && current.url) {
    // A recitation is a single track; the native service has no pause for one, so resuming restarts
    // the same address. It is the same behaviour the notification's Play had before this file.
    playRecitation(current).catch(() => {})
    return
  }
  if (audio && current.url) audio.play().then(() => { playing = true; emit() }).catch(() => {})
}

export function stopRecitation() {
  const mn = mediaNotif()
  try { mn?.stopNative?.().catch?.(() => {}) } catch {}
  if (audio) {
    try { audio.pause(); audio.removeAttribute('src'); audio.load() } catch {}
  }
  try { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none' } catch {}
  const was = playing || starting
  playing = false
  starting = false
  current = { ...current, url: '', onEnded: null }
  if (was) emit()
  else emit()
}

export function isRecitationPlaying() { return playing }
