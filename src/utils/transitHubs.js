// Normalize the two existing reference shapes without changing their facts or verifying them.
export function normalizeTransitHub(row, index = 0) {
  const source = row && typeof row === 'object' ? row : {}
  const routes = Array.isArray(source.routes) ? source.routes : Array.isArray(source.lines) ? source.lines : []
  return { ...source, routes: routes.filter(value => typeof value === 'string'),
    locationLabel: source.city || source.area || '', uiKey: `${source.id || 'legacy-hub'}-${index}` }
}
export function hubMatchesCity(hub, city) {
  return city === 'الكل' || (hub.city ? hub.city === city : typeof hub.area === 'string' && hub.area.includes(city))
}
export function hubMatchesSearch(hub, query) {
  const needle = String(query || '').trim().toLowerCase()
  return !needle || `${hub.hub || ''} ${hub.city || ''} ${hub.area || ''} ${(hub.routes || []).join(' ')}`.toLowerCase().includes(needle)
}
