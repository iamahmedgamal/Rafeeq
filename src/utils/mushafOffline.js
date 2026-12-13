// The offline mushaf download. On Wi-Fi the whole 604-page mushaf downloads by itself and
// stays on the device, so a page opens with no wait. On mobile data nothing downloads and a
// page loads one at a time as it always did. The gate is `navigator.connection.type === 'wifi'`
// and nothing else (mushafWifi.js), re-checked before every page, so a run stops the moment
// Wi-Fi goes and picks up where it stopped when Wi-Fi comes back.
import { countCachedMushafPages, downloadMushafRange } from './mushafCache.js'
import { isOnWifi, subscribeConnection } from './mushafWifi.js'

export const MUSHAF_PAGES = 604
// A stop is a decision, so it is remembered and survives the next app open.
export const AUTO_OFF_KEY = 'rafeeq_mushaf_autodl_off'

const defaultStore = () => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

export function createMushafRunner(deps = {}) {
  const download = deps.download || downloadMushafRange
  const count = deps.count || countCachedMushafPages
  const getStore = deps.store === undefined ? defaultStore : () => deps.store
  const navOf = deps.nav || (() => (typeof navigator !== 'undefined' ? navigator : null))
  const winOf = deps.win || (() => (typeof window !== 'undefined' ? window : null))

  let state = { phase: 'idle', busy: false, auto: false, done: 0, total: 0, failed: 0, skipped: 0, cached: 0 }
  const listeners = new Set()
  let controller = null
  let gateStopped = false
  let finishedThisSession = false
  let starting = false
  let unwatch = null

  const snapshot = () => ({ ...state })
  const emit = () => {
    const s = snapshot()
    for (const fn of [...listeners]) {
      try {
        fn(s)
      } catch {}
    }
  }
  const set = patch => {
    state = { ...state, ...patch }
    emit()
  }

  function autoAllowed() {
    try {
      const s = getStore()
      return !(s && s.getItem(AUTO_OFF_KEY) === '1')
    } catch {
      return true
    }
  }

  function setAutoAllowed(allowed) {
    try {
      const s = getStore()
      if (!s) return
      if (allowed) s.removeItem(AUTO_OFF_KEY)
      else s.setItem(AUTO_OFF_KEY, '1')
    } catch {}
  }

  async function start({ from = 1, to = MUSHAF_PAGES, auto = false } = {}) {
    if (controller) return { started: false, reason: 'busy' }
    if (auto && !autoAllowed()) return { started: false, reason: 'stopped-before' }
    if (auto && !isOnWifi(navOf())) return { started: false, reason: 'not-wifi' }
    const ctrl = new AbortController()
    controller = ctrl
    gateStopped = false
    const total = to - from + 1
    set({ phase: 'running', busy: true, auto, done: 0, total, failed: 0, skipped: 0 })
    let res = { done: 0, total, failed: 0, skipped: 0, quotaStopped: false }
    try {
      res = await download(
        from,
        to,
        p => set({ done: p.done, total: p.total, failed: p.failed || 0, skipped: p.skipped || 0 }),
        ctrl.signal,
        {
          // Checked before every page, so a run that loses Wi-Fi stops instead of spending data.
          shouldContinue: () => {
            const ok = !auto || isOnWifi(navOf())
            if (!ok) gateStopped = true
            return ok
          }
        }
      )
    } catch {
      // The page loop reports what it stored; a thrown page never leaves the store half-written.
    }
    controller = null
    let cached = state.cached
    try {
      cached = await count()
    } catch {}
    const stopped = ctrl.signal.aborted
    const phase = gateStopped ? 'waiting-wifi' : stopped ? 'stopped' : cached >= MUSHAF_PAGES ? 'complete' : 'idle'
    set({
      phase,
      busy: false,
      done: res.done === undefined ? state.done : res.done,
      total: res.total === undefined ? state.total : res.total,
      failed: res.failed || 0,
      skipped: res.skipped || 0,
      cached
    })
    // A run that finished or was stopped does not start itself again this session. One that
    // stopped because Wi-Fi went waits for Wi-Fi and resumes there.
    if (auto && !gateStopped) finishedThisSession = true
    return { started: true, ...res, cached, phase }
  }

  function stop({ byUser = true } = {}) {
    if (!controller) return false
    // Stopping the automatic run is a decision and it survives the next open. Stopping a manual
    // download is not one: a juz the person stopped says nothing about the whole mushaf.
    if (byUser && state.auto) setAutoAllowed(false)
    controller.abort()
    return true
  }

  async function maybeAutoStart() {
    if (controller || starting || finishedThisSession) return false
    if (!autoAllowed()) return false
    if (!isOnWifi(navOf())) return false
    starting = true
    try {
      let cached = 0
      try {
        cached = await count()
      } catch {}
      set({ cached })
      if (cached >= MUSHAF_PAGES) {
        set({ phase: 'complete' })
        finishedThisSession = true
        return false
      }
      if (controller) return false
      await start({ auto: true })
      return true
    } finally {
      starting = false
    }
  }

  function watch() {
    if (!unwatch) {
      const off = subscribeConnection(info => {
        if (controller && state.auto && !info.wifi) {
          gateStopped = true
          stop({ byUser: false })
          return
        }
        if (info.wifi) maybeAutoStart()
      }, navOf(), winOf())
      const dispose = () => {
        off()
        if (unwatch === dispose) unwatch = null
      }
      unwatch = dispose
    }
    // Also called when a stop is lifted by hand, so a watch already in place picks the work up.
    maybeAutoStart()
    return unwatch
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {}
    listeners.add(fn)
    return () => listeners.delete(fn)
  }

  return { getState: snapshot, subscribe, start, stop, watch, autoAllowed, setAutoAllowed }
}

// The download screen explains itself when the device cannot report a link type: nothing will
// start by itself, so the person is told why and points at the button. Silent once it is known,
// and silent when there is nothing left to download.
// The note is a prompt about reading offline, so it only belongs on a screen that is offline and missing pages:
// online, the reader fetches the page and there is nothing to explain (Ahmed, 13 Dec: the tab must not open on a
// download wall).
export function mushafLinkNoteShown({ known, cachedPages, busy, online = false } = {}) {
  if (online !== false) return false
  if (known) return false
  if (busy) return false
  return !(Number(cachedPages) >= MUSHAF_PAGES)
}

let singleton = null
export function mushafRunner() {
  if (!singleton) singleton = createMushafRunner()
  return singleton
}

export const getMushafRunState = () => mushafRunner().getState()
export const subscribeMushafRun = fn => mushafRunner().subscribe(fn)
export const startMushafRun = opts => mushafRunner().start(opts)
export const stopMushafRun = opts => mushafRunner().stop(opts)
export const startMushafAutoWatch = () => mushafRunner().watch()
export const mushafAutoAllowed = () => mushafRunner().autoAllowed()
export const allowMushafAutoDownload = () => mushafRunner().setAutoAllowed(true)
