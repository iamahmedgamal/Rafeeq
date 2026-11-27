// Nearest-to-me across every kind of transport stop/station, from device GPS only.
// No paid APIs: straight-line haversine over the app's own verified coordinate lists,
// directions handed to the maps app via a plain URL.
import { hasCatalogCoordinates } from './catalogBrowse.js'

export function haversineKm(fromLat, fromLng, toLat, toLng) {
  const rad = x => x * Math.PI / 180
  const dLat = rad(Number(toLat) - fromLat)
  const dLng = rad(Number(toLng) - fromLng)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(fromLat)) * Math.cos(rad(Number(toLat))) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function mapsDirectionsUrl(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${Number(lat)},${Number(lng)}`
}

// pools: [{kind, label, items:[{name,lat,lng,...}]}]
// Returns the closest `total` entries across all pools, at most `perKind` from one pool:
// {kind, label, name, km, url, item}
export function nearestAcross(pools, lat, lng, { perKind = 1, total = 3 } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return []
  const hits = []
  for (const pool of Array.isArray(pools) ? pools : []) {
    const items = (Array.isArray(pool?.items) ? pool.items : []).filter(hasCatalogCoordinates)
    const ranked = items
      .map(item => ({
        kind: pool.kind, label: pool.label, name: item.name,
        km: haversineKm(lat, lng, item.lat, item.lng),
        url: mapsDirectionsUrl(item.lat, item.lng), item
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, Math.max(1, perKind))
    hits.push(...ranked)
  }
  return hits.sort((a, b) => a.km - b.km).slice(0, Math.max(1, total))
}

export function distanceLabel(km, lang = 'ar') {
  if (!Number.isFinite(km)) return ''
  if (km < 1) return lang === 'en' ? `${Math.round(km * 1000)} m` : `${Math.round(km * 1000)} م`
  return lang === 'en' ? `${km.toFixed(1)} km` : `${km.toFixed(1)} كم`
}
