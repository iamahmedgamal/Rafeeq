import test from 'node:test'
import assert from 'node:assert/strict'
import { INTERCITY_BUSES, MICROBUS_HUBS, TRAIN_STATIONS, PUBLIC_BUSES } from '../src/data/transit.js'
import { intercityCompanies, busOperators, egyptCities } from '../src/utils/transitOptions.js'

const norm = (s) => String(s || '').replace(/\([^)]*\)/g, '').replace(/للنقل والسياحة|للنقل/g, '').replace(/\s+/g, ' ').trim()

// The form offers a company only if the data knows it, so a submission can be matched back to a bus row
// instead of becoming an operator nobody else has ever heard of.
test('every intercity company the data carries is offered, and «أخرى» stays last', () => {
  const offered = intercityCompanies()
  const offeredKeys = new Set(offered.map(norm))
  for (const bus of INTERCITY_BUSES) {
    assert.ok(offeredKeys.has(norm(bus.company)), `missing company: ${bus.company}`)
  }
  assert.equal(offered[offered.length - 1], 'أخرى')
})

test('every hub city the data carries is offered', () => {
  const offered = new Set(egyptCities())
  for (const hub of MICROBUS_HUBS) {
    assert.ok(offered.has(hub.city), `missing hub city: ${hub.city}`)
  }
})

test('a city named only inside a station name is offered too', () => {
  const offered = new Set(egyptCities())
  const stationCities = TRAIN_STATIONS.map((s) => /\(([^)]+)\)/.exec(s.name)?.[1]).filter(Boolean)
  assert.ok(stationCities.length > 0, 'no station carries a city in its name')
  for (const city of stationCities) assert.ok(offered.has(city), `missing station city: ${city}`)
})

// The operators list has no source in the data: PUBLIC_BUSES carries no operator, company or authority
// field. This test is the record of that gap - the day the data gains such a field it fails, and the typed
// list has to be replaced by the derived one instead of drifting quietly.
test('the operator list is typed because the bus data names no operator', () => {
  const fields = new Set(PUBLIC_BUSES.flatMap((b) => Object.keys(b)))
  for (const f of ['operator', 'company', 'authority', 'agency']) {
    assert.equal(fields.has(f), false, `PUBLIC_BUSES now carries "${f}": derive the operator list from it and delete the typed one`)
  }
  const offered = busOperators()
  assert.ok(offered.length > 0)
  assert.equal(offered[offered.length - 1], 'أخرى')
})
