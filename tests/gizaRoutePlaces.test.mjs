import test from 'node:test'
import assert from 'node:assert/strict'
import GIZA_LINES, {
  GIZA_PARKING_HUBS,
  GIZA_ROUTE_PLACES,
  GIZA_ROUTE_PLACE_STATS,
  GIZA_ENDPOINT_CLASSIFICATION,
} from '../src/data/gizaLines.js'
import { gizaRoutePlaces, gizaRoutePlaceByName, gizaRoutePlaceStats } from '../src/utils/gizaLines.js'

const printedEndpoints = () => {
  const names = new Set()
  for (const doc of GIZA_LINES.documents) {
    if (doc.id === 'tariff_midan_giza') continue
    for (const table of doc.tables) {
      for (const row of table.rows || []) {
        for (const side of ['from', 'to']) {
          const name = String(row[side] || '').trim()
          if (name) names.add(name)
        }
      }
    }
  }
  return names
}

test('every printed endpoint is classified once and the five lists cover all of them', () => {
  const printed = printedEndpoints()
  const lists = GIZA_ENDPOINT_CLASSIFICATION
  const all = [
    ...lists.places,
    ...lists.alreadyAppHub,
    ...lists.alreadyParkingHub,
    ...lists.cairoSide,
    ...lists.outsideGreaterCairo,
  ]
  assert.equal(new Set(all).size, all.length, 'a name appears in more than one list')
  assert.equal(all.length, printed.size)
  for (const name of all) assert.ok(printed.has(name), `${name} is classified but no document prints it`)
  assert.equal(lists.places.length, 66)
  assert.equal(GIZA_ROUTE_PLACE_STATS.places, 66)
  assert.equal(GIZA_ROUTE_PLACE_STATS.printedEndpoints, printed.size)
  assert.deepEqual(GIZA_ROUTE_PLACE_STATS.missingFromDocuments, [])
})

test('a place record carries the printed name, the rows that print it, and nothing it was not given', () => {
  const printed = printedEndpoints()
  const rowIds = new Set()
  const rowReadOn = new Map()
  for (const doc of GIZA_LINES.documents) for (const table of doc.tables) for (const row of table.rows || []) {
    rowIds.add(row.id)
    rowReadOn.set(row.id, row.sourceCheckedAt)
  }
  for (const place of GIZA_ROUTE_PLACES) {
    assert.ok(printed.has(place.name), `${place.name} is not a printed endpoint`)
    assert.equal(place.kind, 'place')
    assert.equal(place.district, null, `${place.name} claims a district`)
    assert.equal(place.coordinates, null, `${place.name} claims a coordinate`)
    assert.equal(place.currentOperationConfirmed, false)
    assert.ok(place.refs.length > 0, `${place.name} has no source row`)
    for (const ref of place.refs) {
      assert.ok(rowIds.has(ref.rowId), `${ref.rowId} is not a row in the file`)
      assert.ok(ref.source.startsWith('http'))
      assert.ok(ref.table)
      assert.equal(typeof ref.page, 'number')
      assert.equal(typeof ref.no, 'number')
      assert.ok(['from', 'to'].includes(ref.side))
      assert.equal(ref.checkedAt, rowReadOn.get(ref.rowId))
    }
    assert.deepEqual(place.printedAs, [...new Set(place.refs.map((ref) => ref.side))])
    assert.ok(place.pages.length === place.refs.length)
  }
})

test('no place record is a hub, and no hub is a place record', () => {
  const hubNames = new Set(GIZA_PARKING_HUBS.map((hub) => hub.name))
  for (const place of GIZA_ROUTE_PLACES) assert.equal(hubNames.has(place.name), false, `${place.name} is both`)
  const placeNames = new Set(GIZA_ROUTE_PLACES.map((place) => place.name))
  for (const hub of GIZA_PARKING_HUBS) assert.equal(placeNames.has(hub.name), false, `${hub.name} is both`)
})

test('two spellings of one place are two records, because that is what the papers print', () => {
  const names = GIZA_ROUTE_PLACES.map((place) => place.name)
  const spellings = names.filter((name) => name === 'العمرانية' || name === 'العمرانيه')
  assert.equal(spellings.length, 2)
  const ids = GIZA_ROUTE_PLACES.map((place) => place.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('the read path returns the places by their printed names and invents nothing', () => {
  const places = gizaRoutePlaces()
  assert.equal(places.length, GIZA_ROUTE_PLACES.length)
  assert.equal(gizaRoutePlaceStats().places, GIZA_ROUTE_PLACES.length)
  const faysal = gizaRoutePlaceByName('فيصل')
  assert.ok(faysal)
  assert.equal(faysal.name, 'فيصل')
  assert.equal(faysal.coordinates, null)
  assert.equal(faysal.district, null)
  assert.equal(gizaRoutePlaceByName('فيصلل'), null)
  assert.equal(gizaRoutePlaceByName('موقف المنيب'), null)
  for (const place of places) assert.ok(place.refs.every((ref) => ref.source.startsWith('http')))
})
