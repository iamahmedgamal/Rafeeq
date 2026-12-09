import {BRT_ROUTE} from '../data/transit.js'
// Main, 10 Dec: «مفيش بحث نصي على خرائط جوجل في أي مكان». The rule is not Places-only, so a BRT station link follows
// the same shape as placeMapUrl: a station with a verified coordinate pair gets a route link, and a station without
// one gets no button at all rather than a Maps search that lands on whatever Google guesses from its name.
// No station coordinates are verified yet, so BRT_ROUTE.stationCoords stays absent and every row renders without a
// link until a sourced pair arrives.
export function brtStationMapUrl(name, coords = BRT_ROUTE.stationCoords) {
  const c = coords?.[name]
  if (!c) return null
  const lat = Number(c.lat), lng = Number(c.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}
