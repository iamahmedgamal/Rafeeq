// Main, 10 Dec: «openstreetmap.org» under a government office is a machine address. The sheet now names the body
// behind a host it was checked against, and a row can carry its own name. Anything else keeps its host rather than
// inventing one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {placeSourceName,placePinSourceLabel} from '../src/utils/placeDiscovery.js'

test('a checked host is named by its body', () => {
  assert.equal(placeSourceName('https://www.nosi.gov.eg/ar/Pages/HomePage/Home.aspx'),'الهيئة القومية للتأمين الاجتماعي')
  assert.equal(placeSourceName('https://traffic.moi.gov.eg/Arabic/Pages/default.aspx'),'بوابة المرور — وزارة الداخلية')
  assert.equal(placeSourceName('https://www.eta.gov.eg/'),'مصلحة الضرائب المصرية')
})

test('an unchecked host stays a host', () => {
  assert.equal(placeSourceName('https://youm7.com/story/1'),'youm7.com')
  assert.equal(placeSourceName('https://seglat.mod.gov.eg/x'),'seglat.mod.gov.eg')
  assert.equal(placeSourceName('not a url'),'')
})

test('a row that names its own source wins over the table', () => {
  const row={coordinateSourceUrl:'https://www.openstreetmap.org/node/1',coordinateSourceName:'دليل محافظة الجيزة'}
  assert.equal(placePinSourceLabel(row),'دليل محافظة الجيزة')
  assert.equal(placePinSourceLabel({coordinateSourceUrl:'https://www.openstreetmap.org/node/1'}),'OpenStreetMap')
  assert.equal(placePinSourceLabel({coordinateSourceName:'   '}),'')
})
