// One publish per burst of admin saves, and only for the classes that changed.
//
// Every admin save already drops the dashboard's own copy of the collection it touched; that is the moment the manifest
// the devices read is out of date. Publishing on each save would read the live collections on every save, and the free
// tier is a hard limit, so the saves that land inside one window collapse into a single publish, and the request names
// only the classes that changed (server/_packs.js renders just those).
//
// Five minutes, not ninety seconds: a publish costs one collection read, up to 600 documents for services, so a
// half-hour editing session is about six publishes and roughly 4k reads instead of 20 and 12k. The cost of the longer
// window is the first publish of an edit, and a page that hides or closes flushes what it has instead of waiting.
export const PACK_PUBLISH_WINDOW_MS = 5 * 60e3

export const PACK_CLASS_OF = Object.freeze({
  services: 'services',
  transitData: 'transitData',
  intercityData: 'intercityData',
  familyGuides: 'familyGuides',
  appContent: 'appContent',
  brandReference: 'brandReference',
  // The prayer card's background is a settings document carried as a pack, so a save on that screen has to ask for it
  // to be re-rendered. Without this line the save lands and the device keeps the background it already has.
  prayerCard: 'prayerCard'
})

// A collection no pack carries is not published: nothing reads it, so a publish would pay for nothing.
export function packClassOf(name) {
  return typeof name === 'string' && Object.prototype.hasOwnProperty.call(PACK_CLASS_OF, name) ? PACK_CLASS_OF[name] : null
}

export function createPackPublishQueue({ send, gapMs = PACK_PUBLISH_WINDOW_MS, setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = timer => clearTimeout(timer) } = {}) {
  if (typeof send !== 'function') throw new TypeError('createPackPublishQueue needs a send function')
  const pending = new Set()
  let timer = null
  const retry = classes => { for (const name of classes) pending.add(name) }
  const flush = () => {
    if (timer) { clearTimer(timer); timer = null }
    const classes = [...pending]
    pending.clear()
    if (!classes.length) return false
    // Fire and forget: a publish that fails must not fail the save that asked for it. The classes go back on the queue
    // instead of being dropped, so the next save - or the next time the page hides - asks again.
    try {
      Promise.resolve(send(classes)).then(result => { if (!result || result.ok === false) retry(classes) }, () => retry(classes))
    } catch { retry(classes) }
    return true
  }
  const queue = name => {
    const cls = packClassOf(name)
    if (!cls) return false
    pending.add(cls)
    if (!timer) timer = setTimer(flush, Math.max(0, Number(gapMs) || 0))
    return true
  }
  return { queue, flush, pending: () => [...pending], cancel: () => { if (timer) clearTimer(timer); timer = null; pending.clear() } }
}

// An edit made just before the page hides or closes must not sit in the window until the next save that may never come.
// A request fired on the way out can still be dropped by the browser, which is why the queue keeps the classes until a
// publish reports success rather than treating the send as done.
export function flushOnHide(queue, { doc = typeof document === 'undefined' ? null : document, win = typeof window === 'undefined' ? null : window } = {}) {
  const onVisibility = () => { try { if (doc && doc.visibilityState === 'hidden') queue.flush() } catch {} }
  const onHide = () => { try { queue.flush() } catch {} }
  try { doc?.addEventListener('visibilitychange', onVisibility) } catch {}
  try { win?.addEventListener('pagehide', onHide) } catch {}
  return () => {
    try { doc?.removeEventListener('visibilitychange', onVisibility) } catch {}
    try { win?.removeEventListener('pagehide', onHide) } catch {}
  }
}
