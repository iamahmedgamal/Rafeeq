// The transport price index at runtime: the bundled copy is the source, the network copy is a freshener.
//
// Why this exists: a fare that changed today used to need a new build and a new APK before anyone saw it.
// The index (a few kB) now also ships as a static file on the site, and the app asks for it when it opens
// the prices section. The bundled copy is what renders first and what renders when the network says no —
// the fetch can only ever replace it with something newer, never leave a screen empty.
//
// Cache policy, chosen against the host as it behaves today (rafeeq-eg.pages.dev answers a static file with
// `cache-control: public, max-age=0, must-revalidate` and an `etag`):
//   - 15 minutes between attempts. Fares change a few times a day at most, and a phone that reopens the
//     section ten times in a row must not send ten requests.
//   - the request is conditional: `If-None-Match` with the stored ETag, and `cache: 'no-cache'` so the
//     browser revalidates instead of serving a stale copy of its own. A 304 costs a header round trip.
//   - no request at all when the device says it is offline.
//   - 4 second cap. The cap is a race against a timer, not a hope that fetch honours an abort signal, so a
//     request that never answers still gives the bundled copy back.
// Anything that is not a 200 with a valid index — a 500, a captive-portal HTML page, half-written JSON —
// leaves the bundled copy in place.
// The bundled copy is passed in rather than imported here: this file has to stay plain JS so node can run it
// in tests without a bundler, the same rule src/utils/productSourceList.js follows.
export const PRICE_INDEX_URL = '/transport-prices.index.json'
export const PRICE_INDEX_TTL_MS = 15 * 60 * 1000
export const PRICE_INDEX_TIMEOUT_MS = 4000
const KEY_DATA = 'rfq_tp_index'
const KEY_ETAG = 'rfq_tp_index_etag'
const KEY_AT = 'rfq_tp_index_at'

// The shape the screens read: a meta block, and for each kind the dated sets the screens pick from. A
// payload that does not carry them is not this file, and swapping it in would empty the price screens.
export function isValidPriceIndex(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  const { meta, trains, buses } = data
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return false
  const dated = (kind) => Array.isArray(kind?.dates) && kind.dates.length > 0 && kind.dates.every((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
  if (!trains || !dated(trains)) return false
  if (!buses || !dated(buses)) return false
  const sets = buses.sets
  if (!sets || typeof sets !== 'object' || Array.isArray(sets) || !Object.keys(sets).length) return false
  return Object.values(sets).every((set) => set && typeof set === 'object' && typeof set.total === 'number')
}

function defaultStore() {
  try {
    return globalThis.localStorage || null
  } catch {
    return null
  }
}

export function readStoredPriceIndex(store = defaultStore()) {
  if (!store) return null
  try {
    const raw = store.getItem(KEY_DATA)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!isValidPriceIndex(data)) return null
    return { data, etag: store.getItem(KEY_ETAG) || '', at: Number(store.getItem(KEY_AT)) || 0 }
  } catch {
    return null
  }
}

function writeStoredPriceIndex(store, data, etag, at) {
  if (!store) return
  try {
    store.setItem(KEY_DATA, JSON.stringify(data))
    store.setItem(KEY_ETAG, etag || '')
    store.setItem(KEY_AT, String(at))
  } catch {
    // A full or disabled storage is not a reason to fail a price refresh: the caller already has the data.
  }
}

function touchStoredPriceIndex(store, at) {
  if (!store) return
  try {
    store.setItem(KEY_AT, String(at))
  } catch {}
}

// Never throws and never returns a promise that rejects: the caller renders `data` and moves on.
export async function refreshPriceIndex(options = {}) {
  const {
    bundled = null,
    fetchImpl = globalThis.fetch,
    store = defaultStore(),
    now = Date.now,
    online = globalThis.navigator?.onLine !== false,
    ttlMs = PRICE_INDEX_TTL_MS,
    timeoutMs = PRICE_INDEX_TIMEOUT_MS,
    url = PRICE_INDEX_URL,
  } = options
  const stored = readStoredPriceIndex(store)
  const fallback = stored ? { data: stored.data, source: 'cache' } : { data: bundled, source: 'bundled' }
  if (!online) return { ...fallback, skipped: 'offline' }
  if (stored && now() - stored.at < ttlMs) return { ...fallback, skipped: 'fresh' }
  if (typeof fetchImpl !== 'function') return { ...fallback, skipped: 'no-fetch' }
  let timer = null
  try {
    const headers = stored?.etag ? { 'If-None-Match': stored.etag } : {}
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), timeoutMs)
    })
    const response = await Promise.race([fetchImpl(url, { headers, cache: 'no-cache' }), timeout])
    if (!response) throw new Error('no response')
    if (response.status === 304) {
      touchStoredPriceIndex(store, now())
      return { ...fallback, notModified: true }
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json()
    if (!isValidPriceIndex(data)) throw new Error('not the price index')
    writeStoredPriceIndex(store, data, response.headers?.get?.('etag') || '', now())
    return { data, source: 'network' }
  } catch (error) {
    return { ...fallback, failed: String(error?.message || error) }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function resetPriceIndexCache(store = defaultStore()) {
  if (!store) return
  try {
    store.removeItem(KEY_DATA)
    store.removeItem(KEY_ETAG)
    store.removeItem(KEY_AT)
  } catch {}
}
