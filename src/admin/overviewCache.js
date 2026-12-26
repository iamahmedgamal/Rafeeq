export const OVERVIEW_CACHE_MS = 5 * 60 * 1000
export function overviewCacheFor(snapshot, key, now = Date.now()) {
  if (!key || snapshot?.key !== key || !Number.isFinite(snapshot.at) || snapshot.at > now || now - snapshot.at >= OVERVIEW_CACHE_MS) return null
  return snapshot
}
export function shouldAutoLoadOverview(sourceBusy, autoBusy, loadedAt) {
  return !sourceBusy && !autoBusy && !loadedAt
}
