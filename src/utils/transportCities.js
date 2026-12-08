// The city a station belongs to, from the city list the operator itself publishes.
//
// The table is a city list (274 cities, Egypt Bus's own Arabic) plus a map from the station name as
// each operator writes it to one of those cities. A station the map does not hold has no city: the
// list does not say which city رمسيس is in, so nothing here guesses one.
const strip = s => String(s == null ? '' : s)
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ة/g, 'ه')
  .replace(/ى/g, 'ي')
  .replace(/\s+/g, ' ')
  .trim()

// Two spellings of one city compare equal here; the string the operator wrote is never rewritten.
export const cityKey = name => strip(name)

export function cityOf (table, stationAr) {
  const map = (table && table.stations) || {}
  const key = strip(stationAr)
  if (!key) return ''
  if (map[key]) return map[key]
  // The map keeps the station name as the operator wrote it. A second operator's spelling of the
  // same station still finds its city, and a station nobody mapped still finds nothing.
  for (const station of Object.keys(map)) if (strip(station) === key) return map[station]
  return ''
}

export function cityNames (table) {
  return ((table && table.cities) || []).map(c => c.nameAr)
}
