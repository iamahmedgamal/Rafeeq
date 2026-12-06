import test from 'node:test'
import assert from 'node:assert/strict'
import GIZA_LINES, { GIZA_PRINTED_ROUTE_SEGMENTS, GIZA_PRINTED_ROUTE_SEGMENT_STATS } from '../src/data/gizaLines.js'
import { gizaPrintedRouteSegments, gizaPrintedRouteSegmentsByRowId, gizaPrintedRouteSegmentStats } from '../src/utils/gizaLines.js'

const rowsById = () => {
  const map = new Map()
  for (const doc of GIZA_LINES.documents) for (const table of doc.tables) for (const row of table.rows || []) map.set(row.id, { doc, table, row })
  return map
}

test('one record for every printed route string that carries no ends, and none for a row that has them', () => {
  const rows = rowsById()
  const expected = [...rows.values()].filter(({ row }) => String(row.route || '').trim() && !(row.from && row.to))
  assert.equal(expected.length, 80)
  assert.equal(GIZA_PRINTED_ROUTE_SEGMENTS.length, expected.length)
  assert.equal(GIZA_PRINTED_ROUTE_SEGMENT_STATS.rows, expected.length)
  assert.deepEqual(GIZA_PRINTED_ROUTE_SEGMENT_STATS.byDocument, { service_vehicles: 80 })
  const ids = new Set(GIZA_PRINTED_ROUTE_SEGMENTS.map((record) => record.rowId))
  for (const { row } of expected) assert.ok(ids.has(row.id), `${row.id} has no record`)
  for (const record of GIZA_PRINTED_ROUTE_SEGMENTS) {
    const entry = rows.get(record.rowId)
    assert.ok(entry, `${record.rowId} is not a row in the file`)
    assert.equal(Boolean(entry.row.from && entry.row.to), false)
  }
})

test('every segment is a piece of the printed string, in order, and the ends are its first and last', () => {
  for (const record of GIZA_PRINTED_ROUTE_SEGMENTS) {
    assert.ok(record.segments.length >= 2, `${record.rowId} has fewer than two segments`)
    for (const segment of record.segments) {
      assert.ok(record.printedRoute.includes(segment), `${segment} is not printed in ${record.printedRoute}`)
    }
    assert.equal(record.from, record.segments[0])
    assert.equal(record.to, record.segments[record.segments.length - 1])
    assert.equal(record.endpointsDerivedFromPrintedRoute, true)
    assert.equal(record.stopsReadFromPage, false)
    // the pieces keep their printed order: each one starts after the one before it
    let cursor = -1
    for (const segment of record.segments) {
      const at = record.printedRoute.indexOf(segment, cursor + 1)
      assert.ok(at > cursor, `${record.rowId} segments are out of order`)
      cursor = at
    }
  }
  assert.deepEqual(GIZA_PRINTED_ROUTE_SEGMENT_STATS.bySegmentCount, { 2: 74, 3: 6 })
})

test('the stored row is untouched: same route string, still no from and no to', () => {
  const rows = rowsById()
  for (const record of GIZA_PRINTED_ROUTE_SEGMENTS) {
    const { row } = rows.get(record.rowId)
    assert.equal(row.route, record.printedRoute)
    assert.equal(row.from, undefined)
    assert.equal(row.to, undefined)
    assert.equal(Array.isArray(row.stops), false)
  }
  assert.equal(GIZA_PRINTED_ROUTE_SEGMENT_STATS.storedRowsChanged, 0)
})

test('a segment record claims nothing the paper did not print', () => {
  const rows = rowsById()
  for (const record of GIZA_PRINTED_ROUTE_SEGMENTS) {
    const { doc, row } = rows.get(record.rowId)
    assert.equal(record.coordinates, null)
    assert.equal(record.currentOperationConfirmed, false)
    assert.equal(record.checkedAt, row.sourceCheckedAt)
    assert.equal(record.source, doc.source)
    assert.equal(record.sourceMd5, doc.sourceMd5)
    assert.ok(record.source.startsWith('http'))
    assert.equal(typeof record.page, 'number')
    assert.equal(typeof record.no, 'number')
  }
})

test('the read path returns the segments and looks them up by row id', () => {
  const records = gizaPrintedRouteSegments()
  assert.equal(records.length, GIZA_PRINTED_ROUTE_SEGMENTS.length)
  assert.equal(gizaPrintedRouteSegmentStats().rows, GIZA_PRINTED_ROUTE_SEGMENTS.length)
  const one = gizaPrintedRouteSegmentsByRowId('service_vehicles/srv_routes/30')
  assert.ok(one)
  assert.equal(one.printedRoute, 'فيصل – ش التحرير-موقف عبد المنعم رياض')
  assert.deepEqual(one.segments, ['فيصل', 'ش التحرير', 'موقف عبد المنعم رياض'])
  assert.equal(one.stopsReadFromPage, false)
  assert.equal(gizaPrintedRouteSegmentsByRowId('service_vehicles/srv_routes/999'), null)
  for (const record of records) assert.equal(record.coordinates, null)
})
