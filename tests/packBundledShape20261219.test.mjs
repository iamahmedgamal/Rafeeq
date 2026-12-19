// The published pack has to be readable by the same reader that parses the app's own asset file.
//
// Measured on the live API, 19 Dec 2026 11:54 (pack_manifest publishedAt 2026-12-18T02:58:08.095Z):
//   transitData  body keys [schemaVersion, class, version, publishedAt, rows] · 1 row · keys id, type, no, targetNo,
//                route, source, sourceDocumentDate, note, currentOperationConfirmed, contentEdit
//   services     body keys [schemaVersion, class, version, publishedAt, rows] · 184 rows
// and the bundled assets the app actually parses:
//   app/src/main/assets/data/bus-data.json  top keys meta, sources, cta_lines, cta_lines_2021_reference,
//       collective_minibus_lines, stops, gtfs_routes, fares_official, servis_fares_dec2026, brt_stations, logos, gaps
//       cta_lines[0] keys line, fare_egp, route_ar, pdf_page, operator, gtfs_route_ids, gtfs_stop_count,
//       gtfs_first_stop, gtfs_last_stop, gtfs_match, id, line_label · stops[0] keys stop_id, stop_name, lat, lon,
//       official_cta_lines · 149 cta_lines, 2997 stops, 1011 gtfs_routes, 7 fares_official
//   app/src/main/assets/data/services.json  top keys BUILTIN (107 rows), EMERGENCY (16 rows)
//
// So the flat rows alone reach a reader with no branch for them. The pack now carries both shapes in one body.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPack, bundledView, ctaLineFromRow, BUNDLED_KEYS, packHash, stableJson } from '../server/_packs.js'

const now = () => '2026-12-19T09:00:00.000Z'
const busRow = {
  id: 'cta_59',
  type: 'هيئة النقل العام (CTA)',
  no: 'هيئة النقل العام 59',
  targetNo: 'هيئة النقل العام 59',
  route: 'الحي الثامن – شارع مكرم عبيد – طريق النصر – امتداد رمسيس – العباسية – أحمد حلمى',
  source: 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf',
  sourceDocumentDate: null,
  sourceDateUnrecorded: true,
  documentPage: 2,
  note: 'المسار من مستند خطوط ومسارات أتوبيسات النقل العام.'
}

test('the transit pack carries the bundled keys beside the rows', () => {
  const { body } = buildPack('transitData', [busRow], now())
  for (const key of ['meta', 'sources', 'cta_lines', 'collective_minibus_lines', 'stops', 'gtfs_routes', 'fares_official']) {
    assert.ok(Object.prototype.hasOwnProperty.call(body, key), `the body has no ${key}`)
  }
  assert.equal(body.rows.length, 1, 'the old rows shape must stay')
  // The rows are the sanitised rows the client already merges by id: the reader drops a null field, and the shape
  // change adds keys beside the rows rather than touching them.
  const { sourceDocumentDate: _dropped, ...sanitised } = busRow
  assert.deepEqual(body.rows[0], sanitised)
  assert.equal(body.rows[0].documentPage, 2)
  assert.deepEqual(BUNDLED_KEYS.transitData, ['meta', 'sources', 'cta_lines', 'collective_minibus_lines', 'stops', 'gtfs_routes', 'fares_official'])
})

test('a bus row keeps the bundled field names in cta_lines', () => {
  const { body } = buildPack('transitData', [busRow], now())
  assert.equal(body.cta_lines.length, 1)
  const line = body.cta_lines[0]
  assert.deepEqual(Object.keys(line).sort(), ['fare_egp', 'gtfs_route_ids', 'id', 'line', 'operator', 'pdf_page', 'route_ar'])
  assert.equal(line.id, 'cta_59')
  assert.equal(line.line, 'هيئة النقل العام 59')
  assert.equal(line.route_ar, busRow.route)
  assert.equal(line.operator, 'هيئة النقل العام (CTA)')
  assert.equal(line.pdf_page, 2, 'the document page the row carries is the pdf_page')
})

test('a field the row does not carry is published blank, never filled from the bundled file', () => {
  const { body } = buildPack('transitData', [busRow], now())
  const line = body.cta_lines[0]
  assert.equal(line.fare_egp, '', 'the row states no fare, so no fare is published')
  assert.equal(line.gtfs_route_ids, '', 'the row states no GTFS id, so none is published')
  assert.deepEqual(body.gtfs_routes, [], 'no row carries a GTFS route, so the section is empty')
  assert.deepEqual(body.fares_official, [], 'no row carries an official fare table, so the section is empty')
  assert.deepEqual(body.sources, {}, 'the collection has no sources table; sources ride on each row')
  assert.deepEqual(body.meta, { built: '2026-12-19' }, 'meta carries only the date it was built')
})

test('a collective minibus row lands in the section its own label names', () => {
  // The asset file keeps the collective lines apart from the CTA lines, with their own two keys. The live collection
  // holds one row, and its label is «نقل جماعي 129»: publishing it as a CTA line would relabel it.
  const collective = { id: 'cairo_collective_129', type: 'bus', no: 'نقل جماعي 129', targetNo: 'نقل جماعي 129', route: 'عرب الطويلة – العتبة', source: 'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf', sourceDocumentDate: '2026-03-12', note: 'مسار.' }
  const { body } = buildPack('transitData', [collective], now())
  assert.deepEqual(body.cta_lines, [], 'a collective line is not a CTA line')
  assert.deepEqual(body.collective_minibus_lines, [{ line: 'نقل جماعي 129', route_ar: 'عرب الطويلة – العتبة' }])
  assert.equal(body.rows.length, 1, 'the row itself is still published')
})

test('a row with a coordinate is a stop, with the bundled stop keys', () => {
  const station = { id: 'cta_term_26', type: 'hub', name: 'الحي الثامن', lat: 30.1, lng: 31.2, note: 'موقف' }
  const { body } = buildPack('transitData', [station], now())
  assert.equal(body.stops.length, 1)
  assert.deepEqual(body.stops[0], { stop_id: 'cta_term_26', stop_name: 'الحي الثامن', lat: 30.1, lon: 31.2, official_cta_lines: '' })
  assert.deepEqual(body.cta_lines, [], 'a hub is not a bus line')
})

test('the services pack carries BUILTIN and EMERGENCY beside the rows', () => {
  const row = { id: 'a', name: 'خدمة' }
  const { body } = buildPack('services', [row], now())
  assert.equal(body.rows.length, 1)
  assert.deepEqual(body.BUILTIN, body.rows, 'BUILTIN is the same rows the reader already merges by id')
  assert.deepEqual(body.EMERGENCY, [], 'no emergency row exists in the collection, so the section is empty')
})

test('a shape change with the same rows still moves the version', () => {
  const { body, version } = buildPack('transitData', [busRow], now())
  // A version hashed over the rows alone would be the stored version of the old body, and the publish path writes
  // nothing when the manifest does not move, so the device would keep reading a body with no bundled keys.
  assert.notEqual(version, packHash(stableJson(body.rows)))
  const again = buildPack('transitData', [busRow], now)
  assert.equal(again.version, version, 'the same content keeps its version')
  const other = buildPack('transitData', [{ ...busRow, route: 'مسار تاني' }], now())
  assert.notEqual(other.version, version, 'different content moves the version')
})

test('publishedAt is not part of the version', () => {
  const a = buildPack('transitData', [busRow], '2026-12-19T09:00:00.000Z')
  const b = buildPack('transitData', [busRow], '2026-12-20T09:00:00.000Z')
  assert.equal(a.version, b.version, 'an unchanged publish must not move the manifest')
  assert.equal(a.body.meta.built, '2026-12-19')
  assert.equal(b.body.meta.built, '2026-12-20')
})

test('a class with no bundled shape is published exactly as before', () => {
  const row = { id: 'b', name: 'علامة' }
  const { body } = buildPack('brandReference', [row], now())
  assert.deepEqual(Object.keys(body).sort(), ['class', 'publishedAt', 'rows', 'schemaVersion', 'version'])
  assert.deepEqual(bundledView('brandReference', [row], now()), {})
})

test('the mapping reads the row it is given and nothing else', () => {
  assert.deepEqual(ctaLineFromRow({ id: 'x', type: 'bus', no: '12', route: 'أ – ب' }), {
    id: 'x', line: '12', fare_egp: '', route_ar: 'أ – ب', pdf_page: '', operator: '', gtfs_route_ids: ''
  })
})
