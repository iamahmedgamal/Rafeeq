import { haversineKm, normalizePlace } from './placesSchema.js'

export const OSM_ATTRIBUTION = '© OpenStreetMap contributors (ODbL)'
export const PROVIDER_POLICIES = {
  nominatim: {
    name: 'Nominatim (OSM)',
    allowAutocomplete: false,
    minIntervalMs: 1100,
    attribution: OSM_ATTRIBUTION
  },
  overpass: {
    name: 'Overpass API',
    allowBulkScrape: false,
    minIntervalMs: 2000,
    attribution: OSM_ATTRIBUTION
  },
  osrm: {
    name: 'OSRM Public Demo',
    guaranteedProduction: false,
    minIntervalMs: 1000,
    attribution: OSM_ATTRIBUTION
  },
  osmTiles: {
    name: 'OSM Public Tile Server',
    allowBulkOfflinePrefetch: false,
    attribution: OSM_ATTRIBUTION
  }
}

const memoryCache = new Map()
const lastCallByProvider = new Map()

function cacheGet(key, ttlMs) {
  const hit = memoryCache.get(key)
  if (!hit) return null
  if (Date.now() - hit.ts > ttlMs) {
    memoryCache.delete(key)
    return null
  }
  return hit.value
}

function cacheSet(key, value) {
  if (memoryCache.size > 200) {
    const oldest = memoryCache.keys().next().value
    if (oldest) memoryCache.delete(oldest)
  }
  memoryCache.set(key, { value, ts: Date.now() })
}

export function assertSafeProviderAction(provider, action) {
  if (provider === 'nominatim' && action === 'autocomplete') {
    throw new Error('Policy violation: Public Nominatim must never be used for search-as-you-type autocomplete.')
  }
  if (provider === 'osmTiles' && action === 'bulk_prefetch') {
    throw new Error('Policy violation: Public OSM tile servers must never be used for bulk offline tile prefetching.')
  }
  return true
}

async function throttledFetchJson(provider, url, options = {}, minIntervalMs = 1100) {
  const now = Date.now()
  const prev = lastCallByProvider.get(provider) || 0
  const wait = minIntervalMs - (now - prev)
  if (wait > 0) await new Promise(r => setTimeout(r, wait))
  lastCallByProvider.set(provider, Date.now())

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null
  try {
    const res = await fetch(url, { ...options, signal: ctrl?.signal })
    if (!res.ok) throw new Error(`${provider} HTTP ${res.status}`)
    return await res.json()
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function createLocationProvider({ fetchImpl = null } = {}) {
  const doFetch = fetchImpl || throttledFetchJson

  return {
    attribution: OSM_ATTRIBUTION,

    findNearbyLocal(places = [], coords = null, { category = 'all', governorate = 'الكل', limit = 20 } = {}) {
      const normalized = places.map(p => normalizePlace(p))
      return normalized
        .filter(p => (category === 'all' || p.category === category))
        .filter(p => (governorate === 'الكل' || p.governorate === governorate))
        .map(p => {
          const distanceKm = coords ? haversineKm(coords.lat, coords.lng, p.latitude, p.longitude) : null
          return { ...p, distanceKm }
        })
        .sort((a, b) => {
          if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm
          return a.name.localeCompare(b.name, 'ar')
        })
        .slice(0, limit)
    },

    async reverseGeocode(lat, lng) {
      const a = Number(lat), o = Number(lng)
      if (!Number.isFinite(a) || !Number.isFinite(o)) return { ok: false, error: 'إحداثيات غير صالحة' }
      const cacheKey = `rev_${a.toFixed(4)}_${o.toFixed(4)}`
      const cached = cacheGet(cacheKey, 24 * 3600 * 1000)
      if (cached) return { ok: true, ...cached, cached: true }

      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(a)}&lon=${encodeURIComponent(o)}&accept-language=ar`
        const data = await doFetch('nominatim', url, { headers: { 'Accept': 'application/json' } }, 1100)
        const result = {
          address: data?.display_name || '',
          governorate: data?.address?.state || data?.address?.city || '',
          attribution: OSM_ATTRIBUTION,
          source: 'nominatim'
        }
        cacheSet(cacheKey, result)
        return { ok: true, ...result, cached: false }
      } catch {
        return { ok: false, fallback: true, address: '', attribution: OSM_ATTRIBUTION }
      }
    },

    async estimateRoute(fromCoords, toCoords, { mode = 'driving', allowRemoteOsrm = false } = {}) {
      const distKm = haversineKm(fromCoords?.lat, fromCoords?.lng, toCoords?.lat, toCoords?.lng)
      if (distKm === null) return { ok: false, error: 'إحداثيات المسار غير مكتملة' }

      // Always compute deterministic offline baseline first
      const avgSpeedKmh = mode === 'walking' ? 4.5 : 28
      const localMinutes = Math.max(1, Math.round((distKm / avgSpeedKmh) * 60))
      const fallbackResult = {
        ok: true,
        distanceKm: Number(distKm.toFixed(2)),
        durationMinutes: localMinutes,
        provider: 'local_haversine',
        approximate: true
      }

      if (!allowRemoteOsrm) return fallbackResult

      const cacheKey = `osrm_${mode}_${Number(fromCoords.lat).toFixed(4)},${Number(fromCoords.lng).toFixed(4)}_${Number(toCoords.lat).toFixed(4)},${Number(toCoords.lng).toFixed(4)}`
      const cached = cacheGet(cacheKey, 6 * 3600 * 1000)
      if (cached) return { ...cached, cached: true }

      try {
        const profile = mode === 'walking' ? 'foot' : 'driving'
        const url = `https://router.project-osrm.org/route/v1/${profile}/${fromCoords.lng},${fromCoords.lat};${toCoords.lng},${toCoords.lat}?overview=false`
        const data = await doFetch('osrm', url, {}, 1000)
        const route = data?.routes?.[0]
        if (!route) return fallbackResult
        const res = {
          ok: true,
          distanceKm: Number((route.distance / 1000).toFixed(2)),
          durationMinutes: Math.max(1, Math.round(route.duration / 60)),
          provider: 'osrm',
          approximate: false,
          attribution: OSM_ATTRIBUTION
        }
        cacheSet(cacheKey, res)
        return res
      } catch {
        return fallbackResult
      }
    }
  }
}
