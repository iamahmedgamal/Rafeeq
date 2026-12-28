// Play Console release state has no API behind it: the Reporting API does not expose review or release
// state, so a live fetch is impossible. What the console said at a known moment is still useful — as
// long as the moment travels with it. So the last read is kept with its timestamp, shown with its age,
// and marked stale after a day instead of quietly passing for current.
export const PLAY_SNAPSHOT_KEY = 'rafeeq.play.releaseSnapshot'
export const PLAY_SNAPSHOT_STALE_MS = 24 * 60 * 60 * 1000

export function parseSnapshot(raw) {
  if (!raw) return null
  let value = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      return null
    }
  }
  if (!value || typeof value !== 'object') return null
  const readAt = Date.parse(value.readAt || '')
  if (!Number.isFinite(readAt)) return null
  const releases = Array.isArray(value.releases)
    ? value.releases
        .filter(r => r && typeof r.version === 'string' && typeof r.status === 'string')
        .map(r => ({ version: r.version.slice(0, 40), status: r.status.slice(0, 80) }))
    : []
  if (!releases.length) return null
  return { releases, readAt: new Date(readAt).toISOString(), source: typeof value.source === 'string' ? value.source.slice(0, 120) : '' }
}

export function snapshotAge(snapshot, now = Date.now()) {
  const readAt = Date.parse(snapshot?.readAt || '')
  if (!Number.isFinite(readAt)) return null
  const ms = Math.max(0, now - readAt)
  return { ms, stale: ms > PLAY_SNAPSHOT_STALE_MS, hours: Math.floor(ms / 3600000), minutes: Math.floor(ms / 60000) }
}

export function ageLabel(age, lang = 'ar') {
  if (!age) return ''
  if (age.minutes < 60) return lang === 'en' ? `${age.minutes} min ago` : `بقالها ${age.minutes} دقيقة`
  if (age.hours < 48) return lang === 'en' ? `${age.hours}h ago` : `بقالها ${age.hours} ساعات`
  const days = Math.floor(age.hours / 24)
  return lang === 'en' ? `${days} days ago` : `بقالها ${days} يوم`
}

export function readSnapshot(storage) {
  try {
    const store = storage || (typeof window !== 'undefined' ? window.localStorage : null)
    return store ? parseSnapshot(store.getItem(PLAY_SNAPSHOT_KEY)) : null
  } catch {
    return null
  }
}

export function writeSnapshot(releases, readAt, storage) {
  if (!Array.isArray(releases) || !releases.length) return null
  const snapshot = parseSnapshot({ releases, readAt, source: 'Play Console' })
  if (!snapshot) return null
  try {
    const store = storage || (typeof window !== 'undefined' ? window.localStorage : null)
    if (store) store.setItem(PLAY_SNAPSHOT_KEY, JSON.stringify(snapshot))
  } catch {
    /* a blocked storage is not a reason to lose the number already on screen */
  }
  return snapshot
}
