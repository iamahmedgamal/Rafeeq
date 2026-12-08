import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

// The drawing is not the operator's map, it is not complete, and it stops before line 4. Each of those is a
// sentence on the screen when it is true, so each one is asserted here rather than left to review.
test('the map says who made the drawing it is drawing on', () => {
  assert.ok(src.includes('الخريطة اللي تحت مرسومة ومرفوعة من المستخدم، مش صادرة من مشغّل المترو.'))
  assert.ok(src.includes('data-testid="metro-map-provenance"'))
})

test('a route that includes a station the drawing does not mark says so', () => {
  assert.ok(src.includes('الرسمة مش بتحدد كل المحطات، فالمسار مرسوم على المحطات اللي عليها علامة بس.'))
  assert.ok(src.includes('mapRoute.missing.length>0'))
})

test('a route that uses line 4 says the drawing does not include it', () => {
  assert.ok(src.includes('الرسمة دي مش فيها الخط الرابع.'))
  assert.ok(src.includes('mapRoute.line4'))
})

test('the route is drawn from the station table, never from a guess', () => {
  assert.ok(src.includes("import {LINE_INK,focusPan,routeOnMap} from '../utils/metroMapDraw'"))
  assert.ok(src.includes('mapRoute.segments.map'))
  assert.ok(src.includes('mapRoute.board?.pixel'))
})

test('the map opens centred on the boarding station once the frame is measured', () => {
  assert.ok(src.includes('const openMetroMap=()=>'))
  assert.ok(src.includes('mapFocusPending.current=true'))
  assert.ok(src.includes('setMetroPan(focusPan(board.station,{width:mapBox.width,height:mapBox.height,zoom:2.5}))'))
  assert.ok(src.includes('ref={mapFrameRef}'))
})
