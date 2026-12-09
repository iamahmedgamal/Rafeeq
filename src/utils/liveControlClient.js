// The kill-switch has its own path, and it is deliberately not the content manifest.
//
// A section the owner withdraws because it is wrong must stop being shown within minutes, not on the phone's next
// manifest fetch, which can be a day away and never happens at all if the app is not reopened. So this is a small
// payload (a few hundred bytes), its own short TTL, and a check whenever the app comes to the foreground rather than
// once per launch.
//
// The ETag work is left to the WebView's HTTP cache on purpose: the request is made with cache:'no-cache', so the
// browser revalidates with the stored validator and an unchanged switch costs a 304 that the app never parses. Setting
// If-None-Match from script would make the request non-simple and add a CORS preflight to every check.
//
// Nothing here talks to Firestore. If the endpoint is not deployed the caller is told so once and can fall back to the
// path the app already has.

export const LIVE_CONTROL_TTL_MS = 15 * 60 * 1000
export const LIVE_CONTROL_KEY = 'rfq_live_control'

const store = storage => {
  try { return storage || (typeof localStorage === 'undefined' ? null : localStorage) } catch { return null }
}

export function readStoredLiveControl(storage, storageKey = LIVE_CONTROL_KEY) {
  try {
    const raw = store(storage)?.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const at = Number(parsed.at)
    if (!Number.isFinite(at) || at <= 0) return null
    if (!parsed.value || typeof parsed.value !== 'object') return null
    return { at, value: parsed.value }
  } catch { return null }
}

export function writeStoredLiveControl(storage, value, at, storageKey = LIVE_CONTROL_KEY) {
  try { store(storage)?.setItem(storageKey, JSON.stringify({ at, value })); return true } catch { return false }
}

export function liveControlFresh(at, now = Date.now(), ttlMs = LIVE_CONTROL_TTL_MS) {
  return Number.isFinite(at) && at > 0 && at <= now + 60000 && now - at < ttlMs
}

export function createLiveControlClient(options = {}) {
  const fetchImpl = options.fetch || ((...args) => globalThis.fetch(...args))
  const now = options.now || (() => Date.now())
  const ttlMs = Number.isFinite(options.ttlMs) ? options.ttlMs : LIVE_CONTROL_TTL_MS
  const storageKey = options.storageKey || LIVE_CONTROL_KEY
  const storage = options.storage
  // The fallback is a bare path, so it would go to the page's own host and not the API's. The caller passes
  // apiUrl(...) today; anyone relying on the fallback must wrap it in apiUrl first.
  const url = options.url || (() => '/api/account?action=live_control')
  const validate = options.validate || (raw => (raw && typeof raw === 'object' ? raw : null))
  let inflight = null
  let unavailable = false

  async function refresh({ force = false } = {}) {
    const t = now()
    const stored = readStoredLiveControl(storage, storageKey)
    if (!force && stored && liveControlFresh(stored.at, t, ttlMs)) return { ok: true, fromCache: true, value: stored.value, at: stored.at }
    if (unavailable) return { ok: false, reason: 'unavailable', value: stored ? stored.value : null }
    if (inflight) return inflight
    inflight = (async () => {
      const keep = reason => ({ ok: false, reason, value: stored ? stored.value : null })
      try {
        const res = await fetchImpl(url(), { method: 'GET', cache: 'no-cache' })
        if (!res) return keep('network')
        // A 404 is the only answer that means "this build is ahead of the deploy". Everything else is a failure to
        // read, and a failure to read must never be mistaken for a withdrawn section or for a live one.
        if (res.status === 404) { unavailable = true; return { ok: false, reason: 'unavailable', value: stored ? stored.value : null } }
        if (res.ok === false) return keep('http')
        let raw = null
        try { raw = await res.json() } catch { return keep('invalid') }
        const value = validate(raw)
        if (!value) return keep('invalid')
        writeStoredLiveControl(storage, value, t, storageKey)
        return { ok: true, fromCache: false, value, at: t }
      } catch {
        return keep('network')
      } finally { inflight = null }
    })()
    return inflight
  }

  return {
    refresh,
    isUnavailable: () => unavailable,
    stored: () => readStoredLiveControl(storage, storageKey),
    reset() { unavailable = false; inflight = null }
  }
}

// Every reason the app has to look again at a switch it already holds: it came back to the screen,
// the window took focus (a Capacitor WebView does not always fire the first), the page came out of
// the back/forward cache, or the phone came back online. That last one is the one that was missing:
// an app opened with no signal kept the copy it had for the rest of the session, because the only
// retry was to background the app and return. A check that is still fresh answers from the stored
// copy without a request, so these can fire freely.
export function watchLiveControlTriggers({ doc, win, onChange } = {}) {
  const stops = []
  const add = (target, type) => {
    try {
      if (!target || typeof target.addEventListener !== 'function') return
      target.addEventListener(type, onChange)
      stops.push(() => { try { target.removeEventListener(type, onChange) } catch {} })
    } catch {}
  }
  add(doc, 'visibilitychange')
  add(win, 'focus')
  add(win, 'pageshow')
  add(win, 'online')
  return () => { stops.forEach((stop) => { try { stop() } catch {} }) }
}
