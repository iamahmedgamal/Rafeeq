// The plan the native side fires when the app is not open.
//
// Two things need a wake-up that a WebView cannot provide: an adhan, because a three minute recording cannot come
// out of a notification channel, and any prayer alert past the point the app's own scheduling reaches, because a
// person who does not open the app for a month must not stop hearing the prayers.
//
// This module decides what is in the plan; android-src/eg/rafeeq/app/AdhanScheduler.java is what arms and fires
// it. Nothing here talks to Android directly, so the plan is built and asserted in a test.

import { PRAYER_KEYS, prayerInstant } from './prayerCalendar.js'
import { adhanChannelFor, adhanNativeFile, adhanSoundForPrayer, PRAYER_VOICES } from './notificationPrefs.js'
import { ADHAN_ADVICE } from '../data/adhanCopy.js'

export const ADHAN_PLAN_VERSION = 1
export const PRAYER_LABELS = { Fajr: 'الفجر', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' }

// One line of the plan. `kind` says who does the work: the audio service plays a recording, or an ordinary
// notification is posted. Both carry everything the native side needs, because when it fires there is no page
// running to ask.
export function buildAdhanPlan({ prefs, days, now = new Date(), coveredUntil = 0, allowAdhan = true } = {}) {
  const events = []
  const floor = now instanceof Date ? now.getTime() : Number(now) || 0
  const covered = Number(coveredUntil) || 0
  const vibrate = prefs?.vibration !== false
  for (const day of Array.isArray(days) ? days : []) {
    if (!day || !day.dateKey || !day.timings) continue
    // A day whose times are not confirmed (highLatitude.js) never gets a recording or an alert: an adhan at a
    // time nobody can vouch for is the one thing this must not do.
    if (day.timeWarning) continue
    for (const key of PRAYER_KEYS) {
      const mode = prefs?.prayers?.[key] || 'adhan'
      if (mode === 'off') continue
      const at = prayerInstant(day.dateKey, day.timings[key], day.timezone)
      if (!at) continue
      const ms = at.getTime()
      if (!Number.isFinite(ms) || ms <= floor) continue
      const label = PRAYER_LABELS[key] || key
      const sound = mode === 'adhan' ? adhanSoundForPrayer(prefs, key) : null
      // Without the exact-alarm exemption the alarm can land an hour late, and a call to prayer that arrives an
      // hour late is worse than the ordinary notification that arrives on time. The notification carries that
      // prayer instead, and nothing is armed here for it.
      if (sound && !allowAdhan) continue
      if (sound) {
        events.push({
          at: ms,
          kind: 'adhan',
          prayer: key,
          label,
          title: `حان الآن موعد أذان ${label}`,
          body: ADHAN_ADVICE,
          sound: sound.id,
          file: adhanNativeFile(sound),
          seconds: Number(sound.seconds) || 180
        })
        continue
      }
      // Everything before this point is already scheduled by the app itself (utils/notificationPrefs.js).
      if (ms <= covered) continue
      const channel = adhanChannelFor(prefs?.muezzin, prefs?.adhanStyle, key, vibrate)
      events.push({
        at: ms,
        kind: 'alert',
        prayer: key,
        label,
        title: `حان الآن موعد أذان ${label}`,
        body: ADHAN_ADVICE,
        channelId: channel.id,
        channelName: `تنبيه صلاة ${(PRAYER_VOICES[key] || {}).label || label}`,
        channelSound: String(channel.sound || ''),
        vibrate
      })
    }
  }
  events.sort((a, b) => a.at - b.at)
  const timezone = (Array.isArray(days) && days.find(day => day && day.timezone)?.timezone) || ''
  return { v: ADHAN_PLAN_VERSION, timezone, coveredUntil: covered, events }
}

// The native bridge, or null in a browser. A Capacitor plugin object is a Proxy that answers every property,
// including `then`, so it is never awaited on its own.
function adhanBridge() {
  try {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return null
    return (cap.Plugins && cap.Plugins.AdhanBridge) || null
  } catch {
    return null
  }
}

export function adhanBridgeAvailable() {
  return Boolean(adhanBridge())
}

// Whether Android will wake this app on the minute. An inexact alarm can land an hour late, so an adhan may only
// stand in for the ordinary notification when this is true. Cached because the answer changes only when the
// person changes it in Android's own settings; it is read again on every app open.
let exactCache = null
export async function refreshAdhanCapability() {
  const state = await adhanPlanState()
  exactCache = state && typeof state.exact === 'boolean' ? state.exact : false
  return exactCache
}
export function adhanExactAllowed() {
  return exactCache === true
}

// Hand the plan over and arm it. Resolves with how many alarms the native side took; a browser gets ok:false and
// nothing changes.
export async function writeAdhanPlan({ prefs, days, now, coveredUntil, allowAdhan = true } = {}) {
  const plan = buildAdhanPlan({ prefs, days, now, coveredUntil, allowAdhan })
  const bridge = adhanBridge()
  if (!bridge || typeof bridge.setPlan !== 'function') return { ok: false, plan, armed: 0 }
  try {
    const res = await bridge.setPlan({ plan: JSON.stringify(plan) })
    return { ok: true, plan, armed: Number(res?.armed) || 0, nextAt: Number(res?.nextAt) || 0 }
  } catch {
    return { ok: false, plan, armed: 0 }
  }
}

// Forget the plan: used when every prayer alert is switched off.
export async function clearAdhanPlan() {
  const bridge = adhanBridge()
  if (!bridge || typeof bridge.clear !== 'function') return false
  try {
    await bridge.clear()
    return true
  } catch {
    return false
  }
}

export async function adhanPlanState() {
  const bridge = adhanBridge()
  if (!bridge || typeof bridge.state !== 'function') return null
  try {
    return await bridge.state()
  } catch {
    return null
  }
}

// A recording that is not bundled in the app is fetched the first time it is chosen, and the bytes are checked
// against the digest in the catalogue before they are kept. Returns {ok, path} or {ok:false, error}.
export async function downloadAdhanSound(sound) {
  if (!sound || !sound.url) return { ok: false, error: 'no_url' }
  const bridge = adhanBridge()
  if (!bridge || typeof bridge.downloadAdhan !== 'function') return { ok: false, error: 'no_bridge' }
  try {
    return await bridge.downloadAdhan({ id: sound.id, url: sound.url, sha256: sound.sha256 || '' })
  } catch (error) {
    return { ok: false, error: String(error?.message || error || 'download_failed') }
  }
}

let previewStopTimer = null
export function stopNativeAdhanPreview() {
  try {
    if (previewStopTimer) { clearTimeout(previewStopTimer); previewStopTimer = null }
  } catch {}
  const bridge = adhanBridge()
  if (bridge && typeof bridge.stopAdhan === 'function') {
    try { bridge.stopAdhan() } catch {}
  }
}

// Play a recording through the service, cut to a preview: the picker uses this for a downloaded file, which the
// web layer cannot read from the app's private storage.
export async function previewAdhanNatively(sound, seconds = 10) {
  if (!sound) return { ok: false, reason: 'no_sound' }
  const bridge = adhanBridge()
  if (!bridge || typeof bridge.playAdhan !== 'function') return { ok: false, reason: 'no_bridge' }
  stopNativeAdhanPreview()
  try {
    await bridge.playAdhan({
      file: adhanNativeFile(sound),
      sound: sound.id,
      label: '',
      title: 'معاينة الأذان',
      seconds: Math.max(5, Math.min(Number(seconds) || 10, 60))
    })
    previewStopTimer = setTimeout(() => { previewStopTimer = null; try { bridge.stopAdhan() } catch {} }, Math.max(5, Math.min(Number(seconds) || 10, 60)) * 1000)
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: String(error?.message || error || 'play_failed') }
  }
}
