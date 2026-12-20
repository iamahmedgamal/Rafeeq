import assert from 'node:assert/strict'
import test from 'node:test'
import { gizaBusRows } from '../src/utils/gizaLines.js'
import { bundledTransitRows } from '../src/admin/bundledTransitRows.js'
import { mergeBusCatalogReport } from '../src/utils/busCatalog.js'
import { printedRouteForBusRow } from '../src/utils/cairoPrinted.js'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { ROW_RULES, TRANSIT_TYPES, rowPasses } from '../src/utils/packValidation.js'
import {
  correctionDocId,
  correctionRowProblem,
  ctaRouteCorrectionFor,
  gizaTargetId,
  mergeCtaRouteCorrections,
  mergeGizaLineCorrections,
  mergeMicrobusLineCorrections,
  mergeTrainCorrections,
  mergeCairoTerminalCorrections,
  cairoTerminalTargetId,
  governorateTariffTargetId,
  mergeGovernorateTariffCorrections,
  microbusTargetId,
  trainTargetId,
} from '../src/utils/bundledTransitCorrections.js'
import { CAIRO_TERMINAL_STATIONS } from '../src/data/cairoTerminalStations.js'
import { cairoTerminalsWithLines } from '../src/data/cairoTerminals.js'
import { GOVERNORATE_TARIFFS } from '../src/data/governorateTariffs.js'
import { TRAINS } from '../src/data/transit.js'
import { MICROBUS_LINES } from '../src/data/microbusLines.js'

// 20 Dec 2026: the Giza documents (497 lines) and the CTA printed routes (239) shipped inside the app with no way to
// be corrected, so a wrong path stayed wrong until a new build. The write path is a `transitData` row of type
// `gizaLine` or `ctaRoute` layered over the bundled row at read time. These tests pin the four things that make that
// safe: the bundled row is never touched, a correction without its own document is refused, no fare travels through
// this path, and the identity a correction points at is the identity the reader sees.

const correction = (over = {}) => ({
  type: 'gizaLine',
  targetId: gizaTargetId('khotoot_jadida/menib_dawahi/1'),
  source: 'https://www.giza.gov.eg/ar/giza-lines.pdf',
  sourceDocumentDate: '2026-12-01',
  route: 'منيب ← الدواحي ← الجيزة',
  ...over,
})

test('a correction is a layer over the bundled row, and the bundled row is not touched', () => {
  const bundled = gizaBusRows().slice(0, 3)
  const snapshot = JSON.parse(JSON.stringify(bundled))
  const target = bundled[0]
  const merged = mergeGizaLineCorrections(bundled, [correction({ targetId: target.id })])

  assert.equal(merged.length, bundled.length, 'a correction never adds a row')
  assert.equal(merged[0].route, 'منيب ← الدواحي ← الجيزة')
  assert.equal(merged[0].corrected, true)
  assert.equal(merged[0].correction.sourceDocumentDate, '2026-12-01')
  // The document's own text and the array it lives in are exactly what they were.
  assert.equal(JSON.stringify(bundled), JSON.stringify(snapshot), 'the bundled array is exactly what it was')
  assert.notEqual(merged[0], bundled[0], 'the merged row is a new object, not the bundled one')
  assert.equal(JSON.stringify(merged.slice(1)), JSON.stringify(bundled.slice(1)), 'rows with no correction pass through unchanged')
})

test('a correction with no source is refused, and the reader keeps the document text', () => {
  const bundled = gizaBusRows().slice(0, 1)
  const target = bundled[0]
  const draft = correction({ targetId: target.id, source: '' })
  assert.ok(correctionRowProblem(draft).source, 'the draft names the missing source')
  const merged = mergeGizaLineCorrections(bundled, [draft])
  assert.equal(merged[0].route, target.route)
  assert.equal(merged[0].corrected, undefined)
})

test('a correction with no document date is refused, and a future date is refused too', () => {
  const bundled = gizaBusRows().slice(0, 1)
  const target = bundled[0]
  for (const over of [{ sourceDocumentDate: '' }, { sourceDocumentDate: '01-12-2026' }, { sourceDocumentDate: '2099-01-01' }]) {
    const draft = correction({ targetId: target.id, ...over })
    assert.ok(correctionRowProblem(draft).sourceDocumentDate, `refused: ${JSON.stringify(over)}`)
    assert.equal(mergeGizaLineCorrections(bundled, [draft])[0].route, target.route)
  }
})

test('no fare travels through this path: the collection rule and the merge both refuse one', () => {
  const draft = correction({ fare: '5' })
  assert.ok(correctionRowProblem(draft).fare, 'the draft is refused for carrying a fare')
  assert.equal(rowPasses('transitData', { id: 'gizaLine_x', ...draft }), false, 'the published row is refused')
  const clean = correction()
  assert.equal(rowPasses('transitData', { id: 'gizaLine_x', ...clean }), true, 'a correction with its source passes')
  // A bundled row carries a `fare` key whose value is undefined (the document priced nothing). What must never happen
  // is the correction turning it into a number the reader would see.
  assert.ok(!mergeGizaLineCorrections(gizaBusRows().slice(0, 1), [draft])[0].fare)
})

test('the identity a correction points at is the identity the reader sees', () => {
  const appRows = gizaBusRows()
  const adminRows = bundledTransitRows('giza')
  // The dashboard lists every Giza document row; the app renders the ones that are lines. Every row the app shows has
  // an identity the dashboard names the same way.
  const adminByTarget = new Map(adminRows.map(row => [row.targetId, row]))
  for (const row of appRows) {
    assert.ok(adminByTarget.has(row.id), `the dashboard cannot name ${row.id}`)
  }
  assert.ok(adminRows.length >= appRows.length)
  // A correction written from the dashboard lands on the row the app renders.
  const target = appRows[0]
  const merged = mergeGizaLineCorrections(appRows, [correction({ targetId: target.id })])
  assert.equal(merged[0].id, target.id)
  assert.equal(merged[0].corrected, true)
  // A Firestore document id cannot carry a slash, and a bundled row id does.
  assert.equal(correctionDocId('gizaLine', target.id).includes('/'), false)
})

test('a CTA correction reaches the printed path on the card, and the document table is unchanged', () => {
  const printed = printedRouteForBusRow(PUBLIC_BUSES.find(row => printedRouteForBusRow(row)))
  assert.ok(printed, 'a CTA row joins to a printed route')
  const layer = { type: 'ctaRoute', targetId: printed.id, source: 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf', sourceDocumentDate: '2026-12-01', path: 'المعادي - وسط البلد - العباسية' }
  assert.equal(ctaRouteCorrectionFor([layer], printed.id)?.path, layer.path)
  const bundledRoutes = [{ id: printed.id, no: printed.printedNumber, path: 'المعادي - العباسية', segments: [] }]
  const snapshot = JSON.parse(JSON.stringify(bundledRoutes))
  const mergedRoutes = mergeCtaRouteCorrections(bundledRoutes, [layer])
  assert.equal(mergedRoutes[0].path, layer.path)
  assert.deepEqual(bundledRoutes, snapshot, 'the bundled route table is not edited')

  const busRow = PUBLIC_BUSES.find(row => printedRouteForBusRow(row)?.id === printed.id)
  const withoutCorrection = printedRouteForBusRow(busRow)
  const withCorrection = printedRouteForBusRow({ ...busRow, printedRouteCorrection: layer })
  assert.equal(withCorrection.corrected, true)
  assert.equal(withCorrection.path, layer.path)
  assert.equal(withCorrection.pathDiffersFromCatalog, true)
  assert.equal(withoutCorrection.corrected, false)
  assert.notEqual(withoutCorrection.path, layer.path)
})

test('a correction row is never rendered as a transport row of its own', () => {
  // The bus merge refuses anything that is not a bus, so a correction cannot become a line on the map.
  const report = mergeBusCatalogReport(PUBLIC_BUSES, [correction({ id: 'gizaLine_x' })])
  assert.equal(report.rows.length, PUBLIC_BUSES.length)
  assert.equal(report.rejected.length, 1)
  assert.equal(report.rejected[0].reason, 'not-bus')
  // The two types travel in transitData so the existing write path can store them, and both are named in the list.
  assert.ok(TRANSIT_TYPES.includes('gizaLine'))
  assert.ok(TRANSIT_TYPES.includes('ctaRoute'))
  assert.equal(typeof ROW_RULES.transitData, 'function')
})

// 20 Dec 2026, after the Giza and CTA path: the 93 microbus lines were the last bundled transport table with no way to
// be corrected. Same three properties, because it is the same mechanism and a second mechanism would be a second set of
// bugs: the correction is a layer, a correction with no source is refused, and the identity is shared with the dashboard.

const microbusCorrection = (over = {}) => ({
  type: 'microbusLine',
  targetId: microbusTargetId(MICROBUS_LINES[0]),
  source: 'https://akhbarelyom.com/news/newdetails/4921011/1/',
  sourceDocumentDate: '2026-12-15',
  stand: 'موقف السلام الجديد',
  ...over,
})

test('a microbus correction is a layer over the bundled line, and the line is not touched', () => {
  const bundled = MICROBUS_LINES.slice(0, 3)
  const snapshot = JSON.parse(JSON.stringify(bundled))
  const merged = mergeMicrobusLineCorrections(bundled, [microbusCorrection({ via: 'طريق بلبيس ← الزقازيق' })])

  assert.equal(merged.length, bundled.length, 'a correction never adds a line')
  assert.equal(merged[0].via, 'طريق بلبيس ← الزقازيق')
  assert.equal(merged[0].corrected, true)
  assert.equal(merged[0].correction.sourceDocumentDate, '2026-12-15')
  assert.equal(JSON.stringify(bundled), JSON.stringify(snapshot), 'the bundled array is exactly what it was')
  assert.equal(JSON.stringify(merged.slice(1)), JSON.stringify(bundled.slice(1)), 'lines with no correction pass through unchanged')
})

test('a microbus correction with no source is refused, and the line keeps the published text', () => {
  const bundled = MICROBUS_LINES.slice(0, 1)
  const target = bundled[0]
  const draft = microbusCorrection({ source: '' })
  assert.ok(correctionRowProblem(draft).source, 'the draft names the missing source')
  const merged = mergeMicrobusLineCorrections(bundled, [draft])
  assert.equal(merged[0].stand, target.stand)
  assert.equal(merged[0].corrected, undefined)
})

test('a microbus correction with no fare field is accepted, and one carrying a fare is refused', () => {
  // The fare was removed from the microbus data itself on 20 Dec 2026, so a correction must not bring one back.
  const bundled = MICROBUS_LINES.slice(0, 1)
  const withFare = microbusCorrection({ fare: 15 })
  assert.ok(correctionRowProblem(withFare).fare, 'a fare is refused by name')
  const merged = mergeMicrobusLineCorrections(bundled, [withFare])
  assert.equal(merged[0].corrected, undefined)
  assert.equal('fare' in merged[0], false, 'no fare reaches the reader')
})

test('the microbus identity the dashboard names is the identity the reader merges on', () => {
  const adminRows = bundledTransitRows('microbus')
  assert.equal(adminRows.length, MICROBUS_LINES.length, 'every bundled line is listed in the dashboard')
  const adminTargets = new Set(adminRows.map(row => row.targetId))
  for (const line of MICROBUS_LINES) {
    assert.ok(adminTargets.has(microbusTargetId(line)), `the dashboard cannot name ${line.city} ← ${line.destination}`)
  }
  // A correction written from the dashboard lands on the line the app renders.
  const merged = mergeMicrobusLineCorrections(MICROBUS_LINES, [microbusCorrection({ destination: 'الزقازيق الجديدة' })])
  assert.equal(merged[0].destination, 'الزقازيق الجديدة')
  assert.equal(merged[0].corrected, true)
  assert.equal(correctionDocId('microbusLine', microbusTargetId(MICROBUS_LINES[0])).includes('/'), false)
})

// 20 Dec 2026: the train timetable was the next bundled table with no write path - 801 services that only a new build
// could correct. Same layer, same evidence rules, identity from the row a person reads.

const trainCorrection = (over = {}) => ({
  type: 'trainService',
  targetId: trainTargetId(TRAINS[0]),
  source: 'https://www.enr.gov.eg/',
  sourceDocumentDate: '2026-12-15',
  dep: '08:15 ص',
  ...over,
})

test('a train correction is a layer over the bundled timetable, and the table is not touched', () => {
  const bundled = TRAINS.slice(0, 3)
  const snapshot = JSON.parse(JSON.stringify(bundled))
  const merged = mergeTrainCorrections(bundled, [trainCorrection({ price: 'ثانية 240 ج' })])

  assert.equal(merged.length, bundled.length, 'a correction never adds a service')
  assert.equal(merged[0].dep, '08:15 ص')
  assert.equal(merged[0].price, 'ثانية 240 ج')
  assert.equal(merged[0].corrected, true)
  assert.equal(JSON.stringify(bundled), JSON.stringify(snapshot), 'the bundled table is exactly what it was')
  assert.equal(JSON.stringify(merged.slice(1)), JSON.stringify(bundled.slice(1)))
})

test('a train correction with no source is refused, and the timetable keeps the published time', () => {
  const bundled = TRAINS.slice(0, 1)
  const draft = trainCorrection({ source: '' })
  assert.ok(correctionRowProblem(draft).source)
  const merged = mergeTrainCorrections(bundled, [draft])
  assert.equal(merged[0].dep, bundled[0].dep)
  assert.equal(merged[0].corrected, undefined)
})

test('the train identity the dashboard names is the identity the planner merges on', () => {
  const adminRows = bundledTransitRows('train')
  assert.equal(adminRows.length, TRAINS.length, 'every bundled service is listed in the dashboard')
  const adminTargets = new Set(adminRows.map(row => row.targetId))
  for (const train of TRAINS.slice(0, 50)) {
    assert.ok(adminTargets.has(trainTargetId(train)), `the dashboard cannot name train ${train.no}`)
  }
  const merged = mergeTrainCorrections(TRAINS, [trainCorrection()])
  assert.equal(merged[0].corrected, true)
})

// Cairo's 67 printed terminal stations: the third bundled table to get a write path. These rows carry their own id, so
// the identity is that id and nothing is derived from a name.

const terminalCorrection = (over = {}) => ({
  type: 'cairoTerminal',
  targetId: cairoTerminalTargetId(CAIRO_TERMINAL_STATIONS[0]),
  source: 'https://www.cairo.gov.eg/',
  sourceDocumentDate: '2026-12-15',
  name: 'عبد المنعم رياض',
  ...over,
})

test('a terminal correction is a layer, and the printed list is not touched', () => {
  const bundled = cairoTerminalsWithLines().slice(0, 3)
  const snapshot = JSON.parse(JSON.stringify(bundled))
  const merged = mergeCairoTerminalCorrections(bundled, [terminalCorrection()])
  assert.equal(merged.length, bundled.length)
  assert.equal(merged[0].name, 'عبد المنعم رياض')
  assert.equal(merged[0].corrected, true)
  assert.equal(JSON.stringify(bundled), JSON.stringify(snapshot))
})

test('a terminal correction with no source is refused', () => {
  const bundled = cairoTerminalsWithLines().slice(0, 1)
  assert.ok(correctionRowProblem(terminalCorrection({ source: '' })).source)
  const merged = mergeCairoTerminalCorrections(bundled, [terminalCorrection({ source: '' })])
  assert.equal(merged[0].corrected, undefined)
})

test('the dashboard names every Cairo terminal the card renders', () => {
  const adminRows = bundledTransitRows('cairoterm')
  const cardRows = cairoTerminalsWithLines()
  assert.equal(adminRows.length, cardRows.length)
  const targets = new Set(adminRows.map(row => row.targetId))
  for (const row of cardRows) assert.ok(targets.has(cairoTerminalTargetId(row)), `the dashboard cannot name ${row.id}`)
})

// The governorate tariff decisions: 22 rows, one per governorate, identified by the governorate.

const tariffCorrection = (over = {}) => ({
  type: 'governorateTariff',
  targetId: governorateTariffTargetId(GOVERNORATE_TARIFFS[0]),
  source: 'https://www.cairo.gov.eg/',
  sourceDocumentDate: '2026-12-15',
  detail: 'التعريفة الجديدة سارية من ١٠ ديسمبر ٢٠٢٦.',
  ...over,
})

test('a tariff correction is a layer over the published decision', () => {
  const bundled = GOVERNORATE_TARIFFS.slice(0, 3)
  const snapshot = JSON.parse(JSON.stringify(bundled))
  const merged = mergeGovernorateTariffCorrections(bundled, [tariffCorrection()])
  assert.equal(merged.length, bundled.length)
  assert.equal(merged[0].detail, 'التعريفة الجديدة سارية من ١٠ ديسمبر ٢٠٢٦.')
  assert.equal(merged[0].corrected, true)
  assert.equal(JSON.stringify(bundled), JSON.stringify(snapshot))
})

test('a tariff correction with no source is refused', () => {
  const bundled = GOVERNORATE_TARIFFS.slice(0, 1)
  assert.ok(correctionRowProblem(tariffCorrection({ source: '' })).source)
  assert.equal(mergeGovernorateTariffCorrections(bundled, [tariffCorrection({ source: '' })])[0].corrected, undefined)
})

test('the dashboard names every governorate the card can show', () => {
  const adminRows = bundledTransitRows('govtariff')
  assert.equal(adminRows.length, GOVERNORATE_TARIFFS.length)
  const targets = new Set(adminRows.map(row => row.targetId))
  for (const row of GOVERNORATE_TARIFFS) assert.ok(targets.has(governorateTariffTargetId(row)), `the dashboard cannot name ${row.gov}`)
})
