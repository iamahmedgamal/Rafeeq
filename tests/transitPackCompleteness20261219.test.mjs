// Is every key the pack generates complete from the source?
//
// The native merge is a key-level put: `base.put(k, over.get(k))` replaces the whole tree under a key. So a pack
// that carries a partial tree under a key does not correct the floor, it deletes the rest of it. This test answers
// the question per key, from the source, so nobody has to assume.
//
// Measured 19 Dec 2026 (pack_manifest publishedAt 2026-12-18T02:58:08.095Z): the live transitData body carries one
// row, and the app's floor is res/raw/transit_data.json, 1,590,727 bytes, sixteen keys, 149 cta_lines and 2997 stops
// in the bus asset. One row against 149 lines is what a key-level replace would publish.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPack, NETWORK_KEYS } from '../server/_packs.js'
import { TRANSIT_PACK_NETWORKS } from '../server/transitPackNetworks.js'
import { assembleTransitData } from '../src/utils/packAssembly.js'
import { METRO_LINES, METRO_STATIONS, LRT_AND_MONORAIL, TRAIN_STATIONS, TRAIN_CLASSES, TRAINS, PUBLIC_BUSES, MICROBUS_HUBS } from '../src/data/transit.js'

const now = () => '2026-12-19T23:00:00.000Z'
const count = value => (Array.isArray(value) ? value.length : value && typeof value === 'object' ? Object.keys(value).length : 0)
const busRow = { id: 'cairo_collective_129', type: 'bus', no: 'نقل جماعي 129', route: 'عرب الطويلة - العتبة' }

// The keys the pack copies from the source, and the source each one comes from. These are complete by construction:
// the body carries the source object itself, not a page of it, so the counts must match exactly.
const FROM_SOURCE = {
  METRO_LINES: () => METRO_LINES,
  METRO_STATIONS: () => METRO_STATIONS,
  LRT_AND_MONORAIL: () => LRT_AND_MONORAIL,
  TRAIN_STATIONS: () => TRAIN_STATIONS,
  TRAIN_CLASSES: () => TRAIN_CLASSES,
  TRAINS: () => TRAINS,
}

test('every key the pack copies from the source is complete: the count equals the source count', () => {
  const { body } = buildPack('transitData', [busRow], now())
  for (const [key, source] of Object.entries(FROM_SOURCE)) {
    const expected = source()
    assert.ok(Object.prototype.hasOwnProperty.call(body, key), `the body has no ${key}`)
    assert.equal(count(body[key]), count(expected), `${key}: ${count(body[key])} in the pack against ${count(expected)} in the source`)
    assert.deepEqual(body[key], expected, `${key} is not the source's own tree`)
  }
  // The same for the superjet keys, which travel from their own modules.
  for (const key of ['SUPERJET_SAMPLE', 'SUPERJET_SAMPLE_24', 'SUPERJET_APP_NOTES']) {
    assert.deepEqual(body[key], TRANSIT_PACK_NETWORKS[key], `${key} is not the source's own tree`)
  }
  // And the numbers, so a silent truncation shows up as a failure and not as a smaller body.
  assert.equal(body.METRO_STATIONS.length, 99)
  assert.equal(body.LRT_AND_MONORAIL.length, 3)
  assert.equal(body.LRT_AND_MONORAIL.reduce((total, network) => total + (network.stations || []).length, 0), 49)
  assert.equal(body.TRAIN_STATIONS.length, 22)
  assert.equal(body.TRAINS.length, 801)
})

test('the keys the pack derives from rows are only as complete as the collection, so a key-level replace is unsafe', () => {
  // One row in the collection, and the same one row in the sections built from it.
  const { body } = buildPack('transitData', [busRow], now())
  assert.equal(body.cta_lines.length + body.collective_minibus_lines.length, 1, 'one row in, one line out')
  assert.equal(body.stops.length, 0, 'the row has no coordinate, so no stop')
  // The source the floor is built from holds far more than one line: a reader that replaces the whole tree under
  // `cta_lines` answers with one line and drops the rest.
  assert.ok(PUBLIC_BUSES.length > 600, `PUBLIC_BUSES is ${PUBLIC_BUSES.length}`)
  assert.ok(MICROBUS_HUBS.length > 70, `MICROBUS_HUBS is ${MICROBUS_HUBS.length}`)
  // The floor rule is what makes it safe: an empty or shorter section does not outrank the floor.
  const floor = { cta_lines: PUBLIC_BUSES, stops: [{ stop_id: 's1' }, { stop_id: 's2' }], ...TRANSIT_PACK_NETWORKS }
  const assembled = assembleTransitData(floor, body)
  assert.equal(assembled.cta_lines.length, PUBLIC_BUSES.length, 'the floor lines survive a pack with one row')
  assert.equal(assembled.stops.length, 2, 'the floor stops survive a pack with no stops')
  assert.equal(assembled.METRO_STATIONS.length, 99, 'and the networks are the pack\'s own complete tree')
})

test('a network key is never partial: it is the whole source tree, every run', () => {
  const first = buildPack('transitData', [busRow], now()).body
  const second = buildPack('transitData', [{ ...busRow, route: 'مسار تاني' }], now()).body
  for (const key of NETWORK_KEYS) {
    assert.deepEqual(first[key], second[key], `${key} changed with the rows, so it is not taken whole from the source`)
  }
})
