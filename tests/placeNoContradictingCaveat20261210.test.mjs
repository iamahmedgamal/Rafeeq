// Main, 10 Dec: «المصدر أو تاريخ المراجعة غير مؤكد» sat right above «المصدر: OpenStreetMap · 9 ديسمبر 2026». The
// caveat is now conditional: it shows only when the pin has no source or no date.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {placePinHasSource} from '../src/utils/placeDiscovery.js'
const src=fs.readFileSync(new URL('../src/components/Places.jsx',import.meta.url),'utf8')

test('the caveat is suppressed exactly when source and date are both there', () => {
  assert.equal(placePinHasSource({coordinateSourceUrl:'https://www.openstreetmap.org/node/1',coordinateVerifiedAt:'2026-12-09'}),true)
  assert.equal(placePinHasSource({coordinateSourceUrl:'https://www.openstreetmap.org/node/1'}),false)
  assert.equal(placePinHasSource({coordinateVerifiedAt:'2026-12-09'}),false)
  assert.equal(placePinHasSource({}),false)
})

test('the sheet passes that condition to the evidence line', () => {
  assert.match(src,/<CatalogEvidence record=\{sheet\} suppressUnknown=\{placePinHasSource\(sheet\)\}\/>/,'the unknown line is conditional, not fixed')
})
