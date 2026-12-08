import test from 'node:test'
import assert from 'node:assert/strict'
import {METRO_LINES} from '../src/data/transit.js'
import {METRO_MAP_PIXELS, METRO_MAP_SIZE} from '../src/data/metroMapPixels.js'
import {focusPan, routeOnMap, stationPixel} from '../src/utils/metroMapDraw.js'

test('every station on lines 1, 2 and 3 has a position on the drawing, and line 4 has none', () => {
  for (const line of ['line1', 'line2', 'line3']) {
    for (const name of METRO_LINES[line].stations) assert.ok(stationPixel(name), `${line}: ${name} has no position`)
  }
  // The line-3 branch shares its first and last station with the trunk and with line 2, so only the four stations
  // between them are new.
  for (const name of ['التوفيقية', 'وادي النيل', 'جامعة الدول العربية', 'بولاق الدكرور']) assert.ok(stationPixel(name), `branch: ${name}`)
  // Line 4 interchanges with lines 1 and 2 at stations that are already drawn, so those keep their position; the
  // stations that belong to line 4 alone have none, and the overlay must say so rather than place them.
  const shared = new Set([...METRO_LINES.line1.stations, ...METRO_LINES.line2.stations, ...METRO_LINES.line3.stations])
  for (const name of METRO_LINES.line4.stations) {
    if (shared.has(name)) assert.ok(stationPixel(name), `${name} is drawn as part of another line`)
    else assert.equal(stationPixel(name), null, `${name} must not be placed`)
  }
  assert.deepEqual(Object.keys(METRO_MAP_PIXELS).sort(), ['line1', 'line2', 'line3', 'line3Branch'])
})

test('a position lies inside the drawing and the line runs in its recorded order', () => {
  for (const [line, list] of Object.entries(METRO_MAP_PIXELS)) {
    for (const [name, x, y] of list) {
      assert.ok(x > 0 && x < METRO_MAP_SIZE.width, `${name} x`)
      assert.ok(y > 0 && y < METRO_MAP_SIZE.height, `${name} y`)
    }
    const drawn = list.map(([name]) => name)
    const recorded = line === 'line3Branch' ? METRO_LINES.line3.branch.slice(1, -1) : [...METRO_LINES[line].stations]
    assert.deepEqual(drawn, recorded, `${line} keeps the recorded station order`)
  }
})

test('a route is drawn only between stations the drawing marks, and the rest is reported', () => {
  const drawn = routeOnMap([{station: 'الشهداء', line: 'line1'}, {station: 'العتبة', line: 'line1'}, {station: 'باب الشعرية', line: 'line3'}])
  assert.equal(drawn.segments.length, 2)
  assert.deepEqual(drawn.missing, [])
  assert.equal(drawn.board.station, 'الشهداء')
  assert.equal(drawn.alight.station, 'باب الشعرية')
  const gap = routeOnMap([{station: 'الشهداء', line: 'line1'}, {station: 'الفسطاط', line: 'line4'}])
  assert.deepEqual(gap.missing, ['الفسطاط'])
  assert.equal(gap.segments.length, 0, 'no segment may be invented to a station with no position')
  assert.equal(gap.line4, true)
})

test('opening on a station puts that station in the middle of the view', () => {
  const view = {width: 390, height: 700, zoom: 2.5}
  const pan = focusPan('السادات', view)
  const pixel = stationPixel('السادات')
  const shown = (pixel.x / METRO_MAP_SIZE.width - 0.5) * view.width * view.zoom + pan.x
  const shownY = (pixel.y / METRO_MAP_SIZE.height - 0.5) * view.height * view.zoom + pan.y
  assert.ok(Math.abs(shown) <= 1 && Math.abs(shownY) <= 1)
  assert.deepEqual(focusPan('الفسطاط', view), {x: 0, y: 0}, 'a station the drawing does not mark cannot be centred')
})
