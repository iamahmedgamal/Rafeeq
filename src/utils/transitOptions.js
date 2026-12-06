import { INTERCITY_BUSES, MICROBUS_HUBS, TRAIN_STATIONS, PUBLIC_BUSES } from '../data/transit.js'

// The community form asks a person to name a company, an operator and a city. Every one of those has to be
// something the data already knows, or the report describes a route nothing can match. So each list is built
// from the imported data first, and the few values the data does not carry are appended after it rather than
// typed in its place.

const norm = (s) => String(s || '').replace(/\([^)]*\)/g, '').replace(/للنقل والسياحة|للنقل/g, '').replace(/\s+/g, ' ').trim()

// Two rows spell the same company differently; the longest spelling carries the most for a reader, so it is
// the one offered.
function onePerCompany(values) {
  const best = new Map()
  for (const v of values) {
    const key = norm(v)
    if (!key) continue
    const held = best.get(key)
    if (!held || String(v).length > String(held).length) best.set(key, v)
  }
  return [...best.values()]
}

// Companies the form offers that the data does not spell the same way are passed in by the component, which
// owns them: an option a person could pick yesterday must not disappear because the data words it differently.
export function intercityCompanies(extras = []) {
  const derived = onePerCompany(INTERCITY_BUSES.map((b) => b.company))
  const seen = new Set(derived.map(norm))
  return [...derived, ...extras.filter((c) => !seen.has(norm(c))), 'أخرى']
}

// The bus data carries no operator, company or authority field at all, so there is nothing to derive from.
// This list is typed on purpose, and tests/communityTransitOptions.test.mjs fails the day the data gains such
// a field, so the typed list cannot outlive its reason.
const TYPED_OPERATORS = [
  'هيئة النقل العام بالقاهرة',
  'مواصلات مصر (Mwasalat Misr)',
  'ميني باص / جمعية نقل جماعي',
  'نقل داخلي بالمحافظات',
  'أتوبيس العاصمة الإدارية'
]

export function busOperators() {
  return [...TYPED_OPERATORS, 'أخرى']
}

export function egyptCities(extras = []) {
  const cities = []
  const add = (c) => {
    const v = String(c || '').trim()
    if (v && !cities.includes(v)) cities.push(v)
  }
  for (const hub of MICROBUS_HUBS) add(hub.city)
  for (const station of TRAIN_STATIONS) add(/\(([^)]+)\)/.exec(station.name)?.[1])
  // An intercity endpoint is free text and often names several places at once, so only the ones that are
  // already a city the data knows are taken from it. The rest would be station names read as cities.
  const known = new Set(cities)
  for (const bus of INTERCITY_BUSES) {
    for (const end of [bus.from, bus.to]) {
      for (const part of String(end || '').split(/[/،]| - /)) {
        const v = part.replace(/\([^)]*\)/g, '').trim()
        if (known.has(v)) add(v)
      }
    }
  }
  for (const extra of extras) add(extra)
  return cities
}
