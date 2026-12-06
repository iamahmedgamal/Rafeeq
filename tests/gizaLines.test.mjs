import test from 'node:test'
import assert from 'node:assert/strict'
import GIZA_LINES from '../src/data/gizaLines.js'
import { gizaDocuments, gizaRows, gizaRowsWithStops, gizaRowById, gizaMatches } from '../src/utils/gizaLines.js'

const allRows = () => {
  const rows = []
  for (const doc of GIZA_LINES.documents) for (const table of doc.tables) for (const row of table.rows || []) rows.push(row)
  return rows
}

const walk = (node, visit) => {
  if (Array.isArray(node)) { node.forEach((item) => walk(item, visit)); return }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) { visit(key, value); walk(value, visit) }
  }
}

test('the Giza file carries the 497 rows read from the nine documents', () => {
  assert.equal(GIZA_LINES.documents.length, 9)
  assert.equal(gizaDocuments().length, 9)
  assert.equal(gizaRows().length, 497)
  assert.equal(allRows().length, 497)
})

test('69 rows carry stops read from their page, and they hold 763 stop entries', () => {
  const carrying = allRows().filter((row) => Array.isArray(row.stops) && row.stops.length)
  assert.equal(carrying.length, 69)
  assert.equal(carrying.reduce((sum, row) => sum + row.stops.length, 0), 763)
  // 72 of them are usable stop by stop; sharekat/masa/4 printed a single stop and keeps it as one.
  const ordered = gizaRowsWithStops()
  assert.equal(ordered.length, 68)
  const single = gizaRowById('sharekat/masa/4')
  assert.deepEqual(single.stops, ['مدينة 15 مايو داخلي'])
})

test('only the sharekat document was read for stops; the other seven carry their own columns', () => {
  const byDoc = {}
  for (const doc of GIZA_LINES.documents) {
    const rows = doc.tables.flatMap((table) => table.rows || [])
    byDoc[doc.id] = rows.filter((row) => Array.isArray(row.stops) && row.stops.length).length
  }
  assert.deepEqual(byDoc, {
    khotoot_jadida: 0, mawqaf_mahwar: 0, sharekat: 69, awkaf_random: 0,
    awkaf_mutawara: 0, official_parking: 0, coop_assoc: 0, service_vehicles: 0,
    tariff_midan_giza: 0,
  })
})

test('every row has an id and a document, and every route row has a source', () => {
  for (const row of gizaRows()) {
    assert.ok(row.id, 'row without id')
    assert.ok(row.document, `row ${row.id} without document`)
    if (row.route || row.stops.length) {
      assert.ok(row.source.startsWith('http'), `row ${row.id} without a source url`)
    }
  }
})

test('only the tariff document carries fares, and every fare row carries its source and its date', () => {
  const withFare = allRows().filter((row) => String(row.fare ?? '').trim() !== '')
  assert.equal(withFare.length, 22)
  for (const row of withFare) {
    assert.ok(row.id.startsWith('tariff_midan_giza/'), `fare outside the tariff document: ${row.id}`)
    assert.match(row.sourceDocumentDate, /^\d{4}-\d{2}-\d{2}$/, `${row.id} without a document date`)
    assert.match(row.fareSource, /^https:\/\//, `${row.id} without a source url`)
    assert.ok(String(row.fareSourceLabel ?? '').trim(), `${row.id} without a source label`)
    assert.equal(row.currentOperationConfirmed, false)
    assert.ok(row.values && row.printed, `${row.id} lost its printed columns`)
  }
  for (const doc of GIZA_LINES.documents) {
    if (doc.id === 'tariff_midan_giza') continue
    const priced = doc.tables.flatMap((table) => table.rows || []).filter((row) => String(row.fare ?? '').trim() !== '')
    assert.deepEqual(priced, [], `${doc.id} carries a fare`)
  }
})

test('a row whose endpoints were derived from its stops starts and ends on those stops', () => {
  const derived = allRows().filter((row) => row.endpointsDerivedFromStops === true)
  assert.ok(derived.length >= 60, `expected the stop-derived rows, found ${derived.length}`)
  for (const row of derived) {
    assert.equal(row.from, row.stops[0], `row ${row.id} from is not its first stop`)
    assert.equal(row.to, row.stops[row.stops.length - 1], `row ${row.id} to is not its last stop`)
  }
})

test('a corrected row reads back with the spelling the page prints', () => {
  const row = gizaRowById('sharekat/ahlia/7')
  assert.ok(row)
  // The page prints زنين for this row; patch 3 had "corrected" it to زينين and the v2 data reverts it.
  assert.equal(row.stops[0], 'زنين')
  assert.equal(row.from, 'زنين')
  assert.equal(row.currentOperationConfirmed, false)
})

test('search finds a line by one of its stops and by its company', () => {
  const rows = gizaRowsWithStops()
  assert.ok(rows.filter((row) => gizaMatches(row, 'زنين')).length >= 5)
  assert.ok(rows.filter((row) => gizaMatches(row, 'الاسراء')).length >= 1)
  assert.equal(rows.filter((row) => gizaMatches(row, '')).length, rows.length)
})

test('a row without a stop list is not given one', () => {
  const without = gizaRows().filter((row) => row.stops.length < 2)
  assert.equal(without.length, 497 - 68)
  for (const row of without) {
    assert.equal(row.stopsReadFromPage, false)
    assert.ok(Array.isArray(row.stops) && row.stops.length <= 1)
  }
})
