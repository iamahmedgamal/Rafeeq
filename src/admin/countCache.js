// The counts family is the most expensive thing the console asks for: several server-side counts plus one count per
// version, and it fired on every home open. The numbers move slowly, so the answer is kept for the session and reused
// without a read. A cached number is only served to a screen that asks for counts, and the cards say when it was read,
// so an old number never looks live.
//
// Kept out of Admin.jsx so the rule can be tested without React or Firebase in the way.
const COUNT_CACHE_KEY = 'rfq_admin_counts_v1'
const COUNT_CACHE_TTL_MS = 6 * 3600e3
const countStore = () => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage } catch { return null } }

export function readCountCache(now = Date.now()) {
  const store = countStore(); if (!store) return null
  try {
    const raw = JSON.parse(store.getItem(COUNT_CACHE_KEY) || 'null')
    if (!raw || !raw.at || !raw.values || now - raw.at > COUNT_CACHE_TTL_MS) return null
    return raw
  } catch { return null }
}

export function writeCountCache(key, value, now = Date.now()) {
  const store = countStore(); if (!store) return
  try {
    const raw = readCountCache(now) || { at: now, values: {} }
    raw.values = { ...raw.values, [key]: value }
    store.setItem(COUNT_CACHE_KEY, JSON.stringify(raw))
  } catch {}
}

export const COUNT_READERS = Object.freeze(['eventsTotal', 'eventsAll', 'installs', 'usersTotal', 'tokens', 'userCounts', 'subsCount'])

// Wraps the count readers in place: the first call reads, the next ones inside the session answer from the cache.
export function withCountCache(readers, now = Date.now()) {
  for (const key of COUNT_READERS) {
    const read = readers[key]
    if (typeof read !== 'function') continue
    readers[key] = async () => {
      const hit = readCountCache(now())
      if (hit && key in hit.values) return hit.values[key]
      const value = await read()
      writeCountCache(key, value, now())
      return value
    }
  }
  return readers
}

// A small session store for any value that is expensive to read and does not change between two screens. Same rule as
// the counts: served only inside the session window, and the caller says where the number came from.
export function readSessionValue(key, now = Date.now(), ttlMs = COUNT_CACHE_TTL_MS) {
  const store = countStore(); if (!store) return null
  try {
    const raw = JSON.parse(store.getItem('rfq_session:' + key) || 'null')
    if (!raw || !raw.at || now - raw.at > ttlMs) return null
    return raw.value
  } catch { return null }
}

export function writeSessionValue(key, value, now = Date.now()) {
  const store = countStore(); if (!store) return
  try { store.setItem('rfq_session:' + key, JSON.stringify({ at: now, value })) } catch {}
}
