import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEditableAppContent } from '../server/_appContentPublication.js'
import { mergeMetroLineOverrides, mergeMetroStationOverrides, metroStationRowId } from '../src/utils/appContent.js'
import { METRO_LINES, METRO_STATIONS } from '../src/data/transit.js'

const doc = items => ({ schemaVersion: 1, items })
const src = { sourceUrl: 'https://www.cairometro.gov.eg/source', sourceDate: '2026-11-20' }
const line = (patch, extra = {}) => ({ kind: 'metroLine', itemId: 'line1', patch, ...src, ...extra })
const st = (patch, extra = {}) => ({ kind: 'metroStation', itemId: metroStationRowId(METRO_STATIONS[0].name), patch, ...src, ...extra })

test('metro line: name and note only, built-in id, official or operator source', () => {
  assert.ok(validateEditableAppContent(doc([line({ name: 'الخط الأول (حلوان - المرج)', note: 'ملاحظة' })])))
  assert.equal(validateEditableAppContent(doc([line({ color: '#000000' })])), null)
  assert.equal(validateEditableAppContent(doc([line({ stations: ['x'] })])), null)
  assert.equal(validateEditableAppContent(doc([line({ note: 'x' }, { itemId: 'line9' })])), null)
  assert.equal(validateEditableAppContent(doc([line({ note: 'x' }, { sourceUrl: 'https://example.com/a' })])), null)
  assert.equal(validateEditableAppContent(doc([line({ note: '<b>x</b>' })])), null)
  assert.equal(validateEditableAppContent(doc([line({ note: 'x' }, { sourceDate: '2999-01-01' })])), null)
})

test('metro station: note and coordinate pair only, name never changes', () => {
  assert.ok(validateEditableAppContent(doc([st({ note: 'مدخل جانبي' })])))
  assert.ok(validateEditableAppContent(doc([st({ lat: 29.85, lng: 31.33 })])))
  assert.equal(validateEditableAppContent(doc([st({ lat: 29.85 })])), null)
  assert.equal(validateEditableAppContent(doc([st({ lat: 0, lng: 0 })])), null)
  assert.equal(validateEditableAppContent(doc([st({ lat: 91, lng: 31 })])), null)
  assert.equal(validateEditableAppContent(doc([st({ name: 'x' })])), null)
  assert.equal(validateEditableAppContent(doc([st({ note: 'x' }, { itemId: 'mst-00000000' })])), null)
})

test('metro mergers apply valid edits and leave everything else untouched', () => {
  const lines = mergeMetroLineOverrides(METRO_LINES, [line({ note: 'ملاحظة' })])
  assert.equal(lines.line1.note, 'ملاحظة')
  assert.deepEqual(lines.line1.stations, METRO_LINES.line1.stations)
  assert.equal(lines.line2, METRO_LINES.line2)
  assert.equal(mergeMetroLineOverrides(METRO_LINES, []), METRO_LINES)
  const stations = mergeMetroStationOverrides(METRO_STATIONS, [st({ lat: 29.86, lng: 31.34 })])
  assert.equal(stations[0].name, METRO_STATIONS[0].name)
  assert.equal(stations[0].lat, 29.86)
  assert.equal(stations[0].coordsUnconfirmed, METRO_STATIONS[0].coordsUnconfirmed)
  assert.equal(stations[1], METRO_STATIONS[1])
})
