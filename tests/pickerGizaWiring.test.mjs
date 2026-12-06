import assert from 'node:assert/strict'
import test from 'node:test'
import { gizaRows, gizaBusRows, gizaNonLineRows, isGizaLineRow } from '../src/utils/gizaLines.js'
import { fareDisplay } from '../src/utils/fareDisplay.js'

test('every Giza document row reaches the grid once, with its document', () => {
  const rows = gizaBusRows()
  const source = gizaRows().filter(isGizaLineRow)
  assert.equal(rows.length, source.length)
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length, 'ids must be unique in the grid')
  for (const row of rows) {
    assert.equal(row.documentRow, true)
    assert.equal(row.currentOperationConfirmed, false)
    assert.match(row.source, /^https?:\/\//)
    assert.ok(String(row.route ?? '').trim() || (row.from && row.to), String(row.id))
  }
  const nonLines = gizaNonLineRows()
  const byDoc = {}
  for (const row of nonLines) byDoc[row.document] = (byDoc[row.document] || 0) + 1
  assert.equal(rows.length + nonLines.length, gizaRows().length)
  console.log(`giza_rows_total=${gizaRows().length} line_rows=${rows.length} non_line_rows=${nonLines.length} ${JSON.stringify(byDoc)}`)
})

test('ordered stops stay ordered stops and endpoint-only rows keep their two endpoints', () => {
  const source = gizaRows().filter(isGizaLineRow)
  const rows = gizaBusRows()
  const expectedStops = source.filter(row => row.stops.length >= 2)
  const withStops = rows.filter(row => Array.isArray(row.stops))
  assert.equal(withStops.length, expectedStops.length)
  for (const row of withStops) {
    assert.ok(row.stops.length >= 2)
    assert.equal(row.endpointsOnly, false)
  }
  const endpointsOnly = rows.filter(row => row.endpointsOnly)
  for (const row of endpointsOnly) {
    assert.equal(row.stops, undefined, `${row.id} must not carry stops it does not have`)
    assert.ok(row.from && row.to, `${row.id} must keep both endpoints`)
  }
  // A row that prints a route but no separate endpoints keeps its printed route and nothing else.
  const routeTextOnly = rows.filter(row => !Array.isArray(row.stops) && !row.endpointsOnly)
  for (const row of routeTextOnly) assert.ok(String(row.route).trim(), `${row.id} without a printed route`)
  assert.equal(withStops.length + endpointsOnly.length + routeTextOnly.length, rows.length)
  console.log(`with_ordered_stops=${withStops.length} endpoint_only=${endpointsOnly.length} printed_route_only=${routeTextOnly.length}`)
})

test('the rows that carry a printed fare print it with their document date', () => {
  const rows = gizaBusRows()
  const withFare = rows.filter(row => String(row.fare ?? '').trim() !== '')
  assert.ok(withFare.length > 0)
  for (const row of withFare) {
    const shown = fareDisplay(row)
    assert.equal(shown.state, 'sourced', String(row.id))
    assert.match(shown.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(shown.source, /^https:\/\//)
    assert.ok(String(row.fareSourceLabel ?? '').trim(), `${row.id} must carry its source label`)
  }
  const withoutDate = rows.filter(row => String(row.fare ?? '').trim() !== '' && !row.sourceDocumentDate)
  assert.equal(withoutDate.length, 0, 'a fare row with no document date must not exist')
  console.log(`giza_fare_rows=${withFare.length} printing_with_date=${withFare.filter(row => fareDisplay(row).state === 'sourced').length}`)
})
