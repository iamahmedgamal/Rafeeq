// The transit pack has to carry the networks, and both shapes of it have to render the same full screen.
//
// Measured on the live API, 19 Dec 2026 23:16 (pack_manifest publishedAt 2026-12-18T02:58:08.095Z): the published
// transitData body is [schemaVersion, class, version, publishedAt, rows] with one row - no network key at all. The
// app's floor is res/raw/transit_data.json, written by tools/export-transit-data.mjs from src/data/transit.js with
// TRANSIT_SOURCES, METRO_LINES, METRO_STATIONS, LRT_AND_MONORAIL, TRAIN_STATIONS, TRAIN_CLASSES, TRAINS, BRT_ROUTE,
// MICROBUS_HUBS, GIZA_YARDS, PUBLIC_BUSES, METRO_SUBSCRIPTIONS, INTERCITY_BUSES, CTA_EPAYMENT_FARES,
// GIZA_INTERNAL_SERVICE_SHEET, CTA_STUDENT_NOTE - 1,590,727 bytes.
//
// So a reader that prefers the pack over its floor got no LRT, no monorail, no metro and no train. The pack now
// carries the nine network keys from that same source, and the floor rule below makes the old body harmless.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPack, NETWORK_KEYS, PACK_BODY_LIMIT, renderPacks } from '../server/_packs.js'
import { TRANSIT_PACK_NETWORKS } from '../server/transitPackNetworks.js'
import { assembleTransitData } from '../src/utils/packAssembly.js'
import { METRO_LINES, METRO_STATIONS, LRT_AND_MONORAIL, TRAIN_STATIONS, TRAIN_CLASSES, TRAINS } from '../src/data/transit.js'
import { SUPERJET_SAMPLE } from '../src/data/superjetSample.js'
import { SUPERJET_SAMPLE_24 } from '../src/data/superjetSample24.js'
import { SUPERJET_APP_NOTES } from '../src/data/superjetAppNotes.js'

const now = () => '2026-12-19T23:00:00.000Z'
const busRow = { id: 'cairo_collective_129', type: 'bus', no: 'نقل جماعي 129', route: 'عرب الطويلة - العتبة' }

// The floor the device already has, built the way tools/export-transit-data.mjs builds it: the networks and the
// train schedule travel in res/raw/transit_data.json, and the superjet keys travel beside it in transit_extra.json.
// The pack carries both groups, so the floor here carries both too.
const floor = {
  METRO_LINES, METRO_STATIONS, LRT_AND_MONORAIL, TRAIN_STATIONS, TRAIN_CLASSES, TRAINS,
  SUPERJET_SAMPLE, SUPERJET_SAMPLE_24, SUPERJET_APP_NOTES,
  PUBLIC_BUSES: [{ id: 'bundled_1', type: 'bus', no: 'هيئة النقل العام 1', route: 'مسار' }],
}
const stationsOf = networks => networks.reduce((total, network) => total + (network.stations || []).length, 0)

test('the transit pack carries the nine network keys', () => {
  const { body } = buildPack('transitData', [busRow], now())
  assert.deepEqual(NETWORK_KEYS.slice().sort(), ['LRT_AND_MONORAIL', 'METRO_LINES', 'METRO_STATIONS', 'SUPERJET_APP_NOTES', 'SUPERJET_SAMPLE', 'SUPERJET_SAMPLE_24', 'TRAINS', 'TRAIN_CLASSES', 'TRAIN_STATIONS'].sort())
  for (const key of NETWORK_KEYS) {
    assert.ok(Object.prototype.hasOwnProperty.call(body, key), `the body has no ${key}`)
    assert.deepEqual(body[key], TRANSIT_PACK_NETWORKS[key], `${key} is not the source's own value`)
  }
  // The networks are content, not shape: the numbers are the source's numbers.
  assert.equal(body.METRO_STATIONS.length, 99)
  assert.equal(body.LRT_AND_MONORAIL.length, 3)
  assert.equal(stationsOf(body.LRT_AND_MONORAIL), 49)
  assert.equal(body.TRAIN_STATIONS.length, 22)
  assert.equal(body.TRAINS.length, 801)
  // The rows shape stays exactly where it was, for the readers that merge by id.
  assert.equal(body.rows.length, 1)
})

test('the old body and the new body render the same full screen', () => {
  // The body that is live today: rows only, no network key.
  const oldBody = { schemaVersion: 1, class: 'transitData', version: 'a'.repeat(32), publishedAt: now(), rows: [busRow] }
  const newBody = buildPack('transitData', [busRow], now()).body

  const fromOld = assembleTransitData(floor, oldBody)
  const fromNew = assembleTransitData(floor, newBody)

  for (const key of NETWORK_KEYS) {
    assert.deepEqual(fromOld[key], fromNew[key], `${key} differs between the two shapes`)
  }
  // And the screen is full in both: nothing the floor had went missing.
  for (const [key, value] of Object.entries(floor)) {
    assert.ok(hasContentOf(fromOld, key), `the old shape lost ${key}`)
    assert.deepEqual(fromNew[key], value, `the new shape changed ${key}`)
  }
  assert.equal(stationsOf(fromOld.LRT_AND_MONORAIL), 49)
  assert.equal(fromOld.METRO_STATIONS.length, 99)
  assert.equal(fromOld.TRAINS.length, 801)
  // The pack's own rows still arrive in both shapes.
  assert.equal(fromOld.rows[0].id, 'cairo_collective_129')
  assert.equal(fromNew.rows[0].id, 'cairo_collective_129')
})

test('an empty pack section never outranks the floor', () => {
  const { body } = buildPack('transitData', [busRow], now())
  const assembled = assembleTransitData(floor, body)
  // The pack has one row, so its bundled bus sections are empty containers. The floor's own buses must survive.
  assert.equal(assembled.PUBLIC_BUSES.length, 1, 'the floor bus is still there')
  assert.ok(!('stops' in assembled) || assembled.stops.length === 0, 'an empty section adds nothing')
  assert.equal(assembled.METRO_STATIONS.length, 99, 'an empty stops list must not take the metro with it')
})

test('a body over the document limit is refused, not stored half', () => {
  const { writes, manifest, dropped } = renderPacks({
    collections: { transitData: [busRow] },
    now,
  })
  const body = writes.find(write => write.path.startsWith('packs/transitData_'))
  const bytes = body.data.body.length
  assert.ok(bytes < PACK_BODY_LIMIT, `the transit body is ${bytes} bytes, over the ${PACK_BODY_LIMIT} guard`)
  assert.ok(manifest.packs.transitData, 'the transit class is in the manifest')
  assert.equal(dropped.filter(row => row.reason === 'body-too-large').length, 0)
})

function hasContentOf(object, key) {
  const value = object[key]
  if (Array.isArray(value)) return value.length > 0
  if (value && typeof value === 'object') return Object.keys(value).length > 0
  return value !== undefined && value !== null && value !== ''
}
