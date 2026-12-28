// The transport index is published with the site, so the app can read the day's set instead of the copy frozen
// inside the build. The bundled copy stays exactly where it was: it is the offline answer, and the data inside
// the APK stays bundled (Ahmed, 11 Dec 2026). The network copy is an addition, never a replacement.
//
// Nothing here throws: a missing network, a 404, an HTML error page or a half-written document all end at the
// bundled index, because a person opening the section offline must still see yesterday's prices with their date
// on screen, not an error.
export const TRANSPORT_INDEX_URL = '/data/transport-prices.index.json'
// The build stamp goes in the URL so the edge can never answer this build with another build's data. On 28 Dec 2026
// /data/transport-prices.index.json came back as an older copy during a deploy - three read-date fields were null while
// the committed file carried the corrected ones - and a browser asking with `cache: 'no-store'` does not stop an edge
// cache in front of it. A URL that changes with the build makes a stale answer impossible, whatever the edge holds.
export const TRANSPORT_BUILD_STAMP = (() => {
  try {
    const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined
    return String((env && env.VITE_RAFEEQ_WEB_BUILD) || '')
  } catch { return '' }
})()
export const versionedIndexUrl = (url = TRANSPORT_INDEX_URL, stamp = TRANSPORT_BUILD_STAMP) =>
  stamp ? `${url}?v=${encodeURIComponent(stamp)}` : url
// A phone on a slow network must not sit on an empty screen, and the app must not swallow whatever a wrong URL
// answers: ten seconds and five megabytes, then the copy we already have.
export const TRANSPORT_FETCH_TIMEOUT_MS = 10000
export const TRANSPORT_MAX_BYTES = 5 * 1024 * 1024
export const TRANSPORT_INDEX_CACHE = 'rfq_transport_index_v1'

const hasShape = value => !!value && typeof value === 'object' && value.buses && value.trains &&
  Array.isArray(value.buses.dates) && value.buses.dates.length > 0

export function parseTransportIndex(text) {
  try {
    const value = JSON.parse(text)
    return hasShape(value) ? value : null
  } catch { return null }
}

export async function loadTransportIndex({ fetchImpl, storage, url = versionedIndexUrl(), bundled,
  timeoutMs = TRANSPORT_FETCH_TIMEOUT_MS, maxBytes = TRANSPORT_MAX_BYTES } = {}) {
  const cached = () => {
    try {
      const raw = storage && storage.getItem(TRANSPORT_INDEX_CACHE)
      const value = raw ? parseTransportIndex(raw) : null
      return value
    } catch { return null }
  }
  const bundle = async () => {
    const value = typeof bundled === 'function' ? await bundled() : bundled
    return hasShape(value) ? value : null
  }

  if (fetchImpl) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null
    try {
      const response = await fetchImpl(url, { cache: 'no-store', signal: controller ? controller.signal : undefined })
      if (response && response.ok) {
        const text = await response.text()
        if (typeof text !== 'string' || text.length > maxBytes) throw new Error('index too large')
        const index = parseTransportIndex(text)
        if (index) {
          try { storage && storage.setItem(TRANSPORT_INDEX_CACHE, text) } catch { /* private mode: no cache, still fresh */ }
          return { index, source: 'network' }
        }
      }
    } catch { /* offline, refused, timed out or too large: fall through to what we already have */ }
    finally { if (timer) clearTimeout(timer) }
  }

  const fromCache = cached()
  if (fromCache) return { index: fromCache, source: 'cache' }
  const fromBundle = await bundle()
  if (fromBundle) return { index: fromBundle, source: 'bundled' }
  return { index: null, source: 'none' }
}
