// Author profiles beside community posts change slowly: a display name, an avatar, a frame, a points total.
// The feed used to read one document per author on every page it rendered, so the same ten authors cost ten
// reads again on every visit, every saved page and every comment page. This keeps a short-lived copy on the
// device, so a repeat page pays nothing, and the misses go out as `in` queries of ten instead of one read each.
//
// It is a display cache, not a source of truth: a stale name is corrected the next time the entry expires, and
// nothing here is used to decide permissions, points or moderation.
export const COMMUNITY_PROFILE_CACHE_TTL_MS = 6 * 3600e3
export const COMMUNITY_PROFILE_CACHE_KEY = 'rfq_community_profiles_v1'
const MAX_ENTRIES = 200

const store = () => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }

function readAll() {
  const s = store(); if (!s) return {}
  try {
    const raw = s.getItem(COMMUNITY_PROFILE_CACHE_KEY); if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch { return {} }
}

export function readCachedProfiles(uids, now = Date.now(), ttlMs = COMMUNITY_PROFILE_CACHE_TTL_MS) {
  const all = readAll(), found = {}
  for (const uid of uids || []) {
    const entry = all[uid]
    if (!entry || typeof entry !== 'object') continue
    if (typeof entry.at !== 'number' || entry.at > now + 60000 || now - entry.at > ttlMs) continue
    if (!entry.data || typeof entry.data !== 'object' || Array.isArray(entry.data)) continue
    found[uid] = entry.data
  }
  return found
}

export function writeCachedProfiles(profiles, now = Date.now()) {
  const s = store(); if (!s) return
  try {
    const all = readAll()
    for (const [uid, data] of Object.entries(profiles || {})) {
      if (uid && data && typeof data === 'object' && !Array.isArray(data)) all[uid] = { at: now, data }
    }
    const keys = Object.keys(all)
    if (keys.length > MAX_ENTRIES) {
      keys.sort((a, b) => (Number(all[a]?.at) || 0) - (Number(all[b]?.at) || 0))
      for (const key of keys.slice(0, keys.length - MAX_ENTRIES)) delete all[key]
    }
    s.setItem(COMMUNITY_PROFILE_CACHE_KEY, JSON.stringify(all))
  } catch {}
}

export function __clearCommunityProfileCacheForTests() { const s = store(); try { s?.removeItem(COMMUNITY_PROFILE_CACHE_KEY) } catch {} }
