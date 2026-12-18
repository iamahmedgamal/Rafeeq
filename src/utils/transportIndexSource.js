// The transport index is published with the site, so the app can read the day's set instead of the copy frozen
// inside the build. The bundled copy stays exactly where it was: it is the offline answer, and the data inside
// the APK stays bundled (Ahmed, 11 Dec 2026). The network copy is an addition, never a replacement.
//
// Nothing here throws: a missing network, a 404, an HTML error page or a half-written document all end at the
// bundled index, because a person opening the section offline must still see yesterday's prices with their date
// on screen, not an error.
export const TRANSPORT_INDEX_URL = '/data/transport-prices.index.json'
export const TRANSPORT_INDEX_CACHE = 'rfq_transport_index_v1'

const hasShape = value => !!value && typeof value === 'object' && value.buses && value.trains &&
  Array.isArray(value.buses.dates) && value.buses.dates.length > 0

export function parseTransportIndex(text) {
  try {
    const value = JSON.parse(text)
    return hasShape(value) ? value : null
  } catch { return null }
}

export async function loadTransportIndex({ fetchImpl, storage, url = TRANSPORT_INDEX_URL, bundled } = {}) {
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
    try {
      const response = await fetchImpl(url, { cache: 'no-store' })
      if (response && response.ok) {
        const text = await response.text()
        const index = parseTransportIndex(text)
        if (index) {
          try { storage && storage.setItem(TRANSPORT_INDEX_CACHE, text) } catch { /* private mode: no cache, still fresh */ }
          return { index, source: 'network' }
        }
      }
    } catch { /* offline or refused: fall through to what we already have */ }
  }

  const fromCache = cached()
  if (fromCache) return { index: fromCache, source: 'cache' }
  const fromBundle = await bundle()
  if (fromBundle) return { index: fromBundle, source: 'bundled' }
  return { index: null, source: 'none' }
}
