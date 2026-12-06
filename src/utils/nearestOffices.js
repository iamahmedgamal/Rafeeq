import { PLACES_BY_SERVICE } from '../data/places.js'
import { mergePlaceOverrides } from './placeContent.js'

// One entry per physical office: the same building often serves several services. The built-in places are merged with
// the published place keys first, so an office renamed, moved or repointed from the panel is compared here too -
// otherwise this screen sends someone to an address the rest of the app has already corrected.
export function officesFor(items) {
  const seen = new Set()
  const out = []
  for (const [serviceId, places] of Object.entries(PLACES_BY_SERVICE)) {
    for (const p of mergePlaceOverrides(places || [], items, serviceId)) {
      const key = p.id || p.name
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ ...p, serviceId })
    }
  }
  return out
}
