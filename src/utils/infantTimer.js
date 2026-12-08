// The feed timer used to live only in component state, so closing the app or switching tabs lost it.
// It is kept in localStorage under rfq_fam_feed_timer until it is stopped.
// Data hygiene, not a medical rule: a saved timer older than 4 hours is discarded on load because it
// is almost certainly a forgotten one, and saving a "feed" of that length would put a wrong value in the log.
export const FEED_TIMER_KEY = 'rfq_fam_feed_timer'
export const FEED_TIMER_MAX_MS = 4 * 3600000

export function loadFeedTimer(storage, now = Date.now()) {
  try {
    const raw = storage?.getItem(FEED_TIMER_KEY)
    if (!raw) return null
    const t = JSON.parse(raw)
    const ok = t && Number.isFinite(t.startedAt) && t.startedAt <= now + 60000 && typeof t.childId === 'string' && t.childId
    if (!ok || now - t.startedAt > FEED_TIMER_MAX_MS) { storage.removeItem(FEED_TIMER_KEY); return null }
    return { startedAt: t.startedAt, childId: t.childId, childName: String(t.childName || ''), note: String(t.note || '') }
  } catch { return null }
}
export function saveFeedTimer(storage, timer) {
  try { timer ? storage.setItem(FEED_TIMER_KEY, JSON.stringify(timer)) : storage.removeItem(FEED_TIMER_KEY) } catch {}
}
