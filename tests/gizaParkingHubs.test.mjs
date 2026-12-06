import test from 'node:test'
import assert from 'node:assert/strict'
import GIZA_LINES, { GIZA_PARKING_HUBS, GIZA_PARKING_HUB_STATS } from '../src/data/gizaLines.js'
import { gizaParkingHubs, gizaParkingHubByName, gizaParkingHubStats } from '../src/utils/gizaLines.js'

const parkingTables = {
  official_parking: ['park_internal', 'park_herm', 'park_regions'],
  awkaf_random: ['random_dakhel', 'random_aqalim'],
  awkaf_mutawara: ['mut_dev', 'mut_taqneen', 'mut_eskan', 'mut_haya1', 'mut_haya2', 'mut_aqalim'],
}

const allRows = () => {
  const rows = []
  for (const doc of GIZA_LINES.documents) for (const table of doc.tables) for (const row of table.rows || []) rows.push({ doc, table, row })
  return rows
}

const parkingRows = () => allRows().filter(({ doc, table }) => (parkingTables[doc.id] || []).includes(table.id))

const isControlOrVehicles = (name) => /^(كنترول|سيارات|-\s*كنترول|-\s*سيارات)/.test(String(name || '').trim())

test('the row count in the file is derived from the tables and includes the tariff rows', () => {
  const rows = allRows()
  const tariff = rows.filter(({ doc }) => doc.id === 'tariff_midan_giza')
  assert.equal(tariff.length, 22)
  assert.equal(GIZA_LINES.meta.counts.rows, rows.length)
  assert.equal(GIZA_LINES.meta.counts.rows, 497)
  // the tariff rows are inside the count, not outside it: the count without them would be 475
  assert.equal(GIZA_LINES.meta.counts.rows - tariff.length, 475)
  assert.equal(GIZA_LINES.meta.counts.documents, GIZA_LINES.documents.length)
})

test('every other count in the file matches the tables it claims to count', () => {
  const rows = allRows().map(({ row }) => row)
  const withStops = rows.filter((row) => Array.isArray(row.stops) && row.stops.length)
  assert.equal(GIZA_LINES.meta.counts.rowsWithStops, withStops.length)
  assert.equal(GIZA_LINES.meta.counts.stopEntries, withStops.reduce((sum, row) => sum + row.stops.length, 0))
  const corrected = rows.filter((row) => row.correctedFrom || row.fieldCorrections || row.lineCorrections || row.nameCorrections)
  assert.equal(GIZA_LINES.meta.counts.rowsWithACorrection, corrected.length)
  const aligned = withStops.filter((row) => String(row.from || '') === String(row.stops[0] || '')
    && String(row.to || '') === String(row.stops[row.stops.length - 1] || ''))
  assert.equal(GIZA_LINES.meta.counts.rowsWithStopsEndpointsAligned, aligned.length)
  assert.equal(GIZA_LINES.meta.counts.endpointMismatches, withStops.length - aligned.length)
  assert.ok(GIZA_LINES.meta.counts.derivedFrom, 'the counts must say where they come from')
})

test('the notes that said the data was in no repository and carried no fare are gone', () => {
  assert.equal('notInRepo' in GIZA_LINES.meta, false)
  assert.equal('noFares' in GIZA_LINES.meta, false)
  assert.match(GIZA_LINES.meta.faresRule, /tariff_midan_giza/)
})

test('one hub per printed موقف name, and no hub for a control point or a vehicle row', () => {
  const rows = parkingRows()
  const expected = [...new Set(rows.map(({ row }) => String(row.stop || '').trim()).filter((name) => name && !isControlOrVehicles(name)))]
  assert.equal(GIZA_PARKING_HUBS.length, expected.length)
  assert.equal(GIZA_PARKING_HUBS.length, 140)
  for (const hub of GIZA_PARKING_HUBS) {
    assert.equal(isControlOrVehicles(hub.name), false, `${hub.name} is not a place a rider stands at`)
  }
  const names = GIZA_PARKING_HUBS.map((hub) => hub.name)
  assert.equal(new Set(names).size, names.length)
})

test('no parking row is lost: every row is either a hub ref or a row that is not a hub', () => {
  const rows = parkingRows()
  const refs = GIZA_PARKING_HUBS.flatMap((hub) => hub.refs)
  const notHubs = rows.filter(({ row }) => isControlOrVehicles(row.stop))
  assert.equal(refs.length + notHubs.length, rows.length)
  assert.equal(rows.length, 184)
  const rowIds = new Set(rows.map(({ row }) => row.id))
  for (const ref of refs) assert.ok(rowIds.has(ref.rowId), `${ref.rowId} is not a row in the file`)
  assert.equal(GIZA_PARKING_HUB_STATS.rowsRead, rows.length)
  assert.equal(GIZA_PARKING_HUB_STATS.hubs, GIZA_PARKING_HUBS.length)
})

test('every hub is sourced to the document, table, page and printed row it came from', () => {
  const documents = new Map(GIZA_LINES.documents.map((doc) => [doc.id, doc]))
  const rowReadOn = new Map()
  for (const doc of GIZA_LINES.documents) for (const table of doc.tables) for (const row of table.rows || []) rowReadOn.set(row.id, row.sourceCheckedAt)
  for (const hub of GIZA_PARKING_HUBS) {
    assert.ok(hub.refs.length > 0, `${hub.name} has no source`)
    for (const ref of hub.refs) {
      const doc = documents.get(ref.document)
      assert.ok(doc, `${hub.name} points at an unknown document ${ref.document}`)
      assert.equal(ref.source, doc.source)
      assert.equal(ref.sourceMd5, doc.sourceMd5)
      assert.ok(ref.table, `${hub.name} has no table`)
      assert.equal(typeof ref.page, 'number')
      assert.equal(typeof ref.no, 'number')
      assert.ok(ref.printedName, `${hub.name} ref has no printed name`)
      assert.equal(ref.checkedAt, rowReadOn.get(ref.rowId))
    }
    assert.ok(hub.pages.length > 0)
    assert.ok(hub.documents.length > 0)
  }
})

test('no hub carries a coordinate and none claims to be operating today', () => {
  for (const hub of GIZA_PARKING_HUBS) {
    assert.equal(hub.coordinates, null)
    assert.equal('lat' in hub, false)
    assert.equal('lng' in hub, false)
    assert.equal(hub.currentOperationConfirmed, false)
    for (const ref of hub.refs) assert.equal(ref.currentOperationConfirmed, false)
  }
  assert.equal(GIZA_PARKING_HUB_STATS.coordinates, 0)
})

test('the printed name is kept exactly as the document prints it, and the read path returns it', () => {
  const printed = new Set(parkingRows().map(({ row }) => String(row.stop || '').trim()))
  for (const hub of GIZA_PARKING_HUBS) assert.ok(printed.has(hub.name), `${hub.name} is not a printed name`)
  const hubs = gizaParkingHubs()
  assert.equal(hubs.length, GIZA_PARKING_HUBS.length)
  assert.equal(gizaParkingHubStats().hubs, GIZA_PARKING_HUBS.length)
  // a name the document prints with its own spacing and parentheses survives the read path unchanged
  const quoted = gizaParkingHubByName('موقف القبايات ( حياه كريمه )')
  assert.ok(quoted)
  assert.equal(quoted.name, 'موقف القبايات ( حياه كريمه )')
  assert.equal(gizaParkingHubByName('موقف لا وجود له'), null)
  for (const hub of hubs) {
    assert.equal(hub.coordinates, null)
    assert.equal(hub.currentOperationConfirmed, false)
    assert.ok(hub.refs.every((ref) => ref.source.startsWith('http')))
  }
})
