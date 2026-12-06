// Normalize the two existing reference shapes without changing their facts or verifying them.
export function normalizeTransitHub(row, index = 0) {
  const source = row && typeof row === 'object' ? row : {}
  const routes = Array.isArray(source.routes) ? source.routes : Array.isArray(source.lines) ? source.lines : []
  return { ...source, routes: routes.filter(value => typeof value === 'string'),
    locationLabel: source.city || source.area || '', uiKey: `${source.id || 'legacy-hub'}-${index}` }
}
// A place line earns its space only if it says something the name does not. Compare normalised -
// brackets, dashes, punctuation and spacing removed - and treat containment either way as an echo.
export function placeAddsNothing(place, name) {
  const norm = v => String(v || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\(\)\[\]\{\}<>«»"'.,،؛:!?\-–—\/\\]/g, ' ').replace(/\s+/g, '').trim()
  const p = norm(place), n = norm(name)
  if (!p) return true
  if (!n) return false
  return n.includes(p) || p.includes(n)
}

export function hubMatchesCity(hub, city) {
  return city === 'الكل' || (hub.city ? hub.city === city : typeof hub.area === 'string' && hub.area.includes(city))
}
export function hubMatchesSearch(hub, query) {
  const needle = String(query || '').trim().toLowerCase()
  return !needle || `${hub.hub || ''} ${hub.place || ''} ${hub.city || ''} ${hub.area || ''} ${(hub.routes || []).join(' ')}`.toLowerCase().includes(needle)
}
