import { catalogSearchKey, hasCatalogCoordinates } from './catalogBrowse.js'

// This is an offline chunk, shared by the school and office screens. Row order is not a join key.
let inventoryPromise
export function loadPlaceCoordinateInventory() {
  if (!inventoryPromise) inventoryPromise = import('../data/rafeeqCoordinates.json?url')
    .then(({ default: url }) => fetch(url))
    .then(response => { if (!response.ok) throw new Error('Could not load bundled coordinates'); return response.json() })
    .then(makePlaceCoordinateInventory)
    .catch(error => { inventoryPromise = undefined; throw error })
  return inventoryPromise
}

const allowedOfficialKinds = new Set(['official', 'moe_geoportal', 'school_official'])
const allowedCommunityKinds = new Set(['egyptschools_site', 'hadanty_site', 'osm', 'photon_name_search'])
const publicSource = /^https?:\/\/[^\s]+$/i
const keyOf = (type, name, area) => JSON.stringify([type, catalogSearchKey(name), catalogSearchKey(area)])

export function makePlaceCoordinateInventory(rows) {
  const entries = []
  const byIdentity = new Map()
  rows.forEach(([name, type, area, precision, lat, lng, sourceKind, sourceUrl, sourceNote], index) => {
    const entry = { index, name, type, area, precision, lat, lng, sourceKind, sourceUrl, sourceNote }
    const key = keyOf(type, name, area)
    const matches = byIdentity.get(key) ?? []
    matches.push(entry)
    byIdentity.set(key, matches)
    entries.push(entry)
  })
  return { entries, byIdentity }
}

// School names only match their recorded location, including the existing governorate/area format.
// Offices may share both names and towns: if that identity has more than one candidate, hold all joins.
export function matchPlaceCoordinate(inventory, row, type) {
  if (!inventory || !row?.name || row.coordinateConflict || row.schoolEdit?.verification === 'unconfirmed') return null
  if (row.placeTextSource?.fields?.some(field => ['name', 'lat', 'lng', 'address', 'area', 'gov'].includes(field))) return null
  const area = row.area || row.group || row.gov || ''
  const areas = new Set([area])
  if (row.gov && row.area?.startsWith(`${row.gov} · `)) areas.add(row.area.slice(row.gov.length + 3))
  if (type === 'office' && row.gov) areas.add(row.gov)
  const matches = [...new Set([...areas].flatMap(value => inventory.byIdentity.get(keyOf(type, row.name, value)) ?? []))]
  return matches.length === 1 ? matches[0] : null
}

export function isBuildingCoordinate(entry) {
  if (!entry || !publicSource.test(entry.sourceUrl) || !hasCatalogCoordinates(entry)) return false
  return (entry.precision === 'exact' && allowedOfficialKinds.has(entry.sourceKind)) ||
    (entry.precision === 'community' && allowedCommunityKinds.has(entry.sourceKind))
}

export function buildingDirectionsUrl(entry) {
  return isBuildingCoordinate(entry) ? `https://www.google.com/maps/dir/?api=1&destination=${entry.lat},${entry.lng}` : null
}

// Even general-purpose nearest and map code cannot consume an approximate pin from an overlay.
export function withPlaceCoordinate(row, entry) {
  if (!entry) return row
  const usable = isBuildingCoordinate(entry)
  return { ...row, coordinateEntry: entry, lat: usable ? entry.lat : null, lng: usable ? entry.lng : null,
    coordinatesVerified: usable && entry.precision === 'exact', coordinateSourceUrl: usable ? entry.sourceUrl : null,
    coordinateNote: entry.sourceNote }
}

export function placeCoordinateLabel(entry, lang = 'ar') {
  if (isBuildingCoordinate(entry)) return entry.precision === 'exact'
    ? (lang === 'en' ? 'Building location from the official source' : 'موقع المبنى من المصدر الرسمي')
    : (lang === 'en' ? 'Map or directory pin, not an official source' : 'دبوس من خريطة أو دليل، مش مصدر رسمي')
  if (entry?.precision === 'area') return lang === 'en' ? 'Approximate area, not the building' : 'المنطقة تقريبية، مش موقع المبنى'
  if (entry?.precision === 'governorate') return lang === 'en' ? 'Governorate only, not the building' : 'المحافظة بس، مش موقع المبنى'
  return lang === 'en' ? 'No verified building location' : 'مفيش موقع مؤكد للمبنى'
}
