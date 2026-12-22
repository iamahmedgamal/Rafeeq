import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seatMapLayout, SEAT_SIZE } from '../src/utils/seatMapLayout.js'

// Go Bus answers one row per seat with its pixel position in the operator's own layout. The screen draws that layout
// instead of a grid we invented, and it draws nothing at all when the read failed (Ahmed, 22 Dec 2026).
const real = [
  { no: 1, row: 1, col: 1, x: 60, y: 40, taken: true, priceEgp: 600 },
  { no: 2, row: 1, col: 2, x: 120, y: 40, taken: true, priceEgp: 600 },
  { no: 3, row: 1, col: 4, x: 240, y: 40, taken: false, priceEgp: 600 },
  { no: 4, row: 1, col: 5, x: 300, y: 40, taken: false, priceEgp: 600 },
  { no: 0, row: 0, col: 0, x: 265, y: -1, taken: false, priceEgp: null }
]

test('the front of the bus is not a seat and is not drawn', () => {
  const layout = seatMapLayout(real)
  assert.deepEqual(layout.cells.map(cell => cell.no), [1, 2, 3, 4], 'SeatNo 0 (the front) became a seat')
  assert.equal(layout.free, 2)
  assert.equal(layout.taken, 2)
})

test('positions come from the operator, relative to the bus, and fit the box', () => {
  const layout = seatMapLayout(real)
  const first = layout.cells.find(cell => cell.no === 1)
  const last = layout.cells.find(cell => cell.no === 4)
  assert.equal(first.left, 0)
  assert.equal(last.left, 240)
  assert.equal(layout.width, 240 + SEAT_SIZE)
  assert.ok(layout.cells.every(cell => cell.left >= 0 && cell.top >= 0))
})

test('a seat with no position is counted, never placed at zero', () => {
  const layout = seatMapLayout([...real, { no: 9, x: null, y: null, taken: null }])
  assert.ok(!layout.cells.some(cell => cell.no === 9), 'a seat with no position was placed at the corner')
  assert.equal(layout.unplaced, 1)
})

test('an empty or unreadable answer gives no map to draw', () => {
  assert.equal(seatMapLayout([]).cells.length, 0)
  assert.equal(seatMapLayout(null).cells.length, 0)
  assert.equal(seatMapLayout([{ no: 0, x: 10, y: 10 }]).cells.length, 0)
})

test('the screen draws the map, and draws nothing when the read failed', () => {
  const src = fs.readFileSync(new URL('../src/components/BusLiveTrips.jsx', import.meta.url), 'utf8')
  assert.match(src, /data-testid="bus-seat-grid"/)
  assert.match(src, /data-testid="bus-seat"/)
  assert.match(src, /seatMapLayout\(seatAnswer\.seats\)/)
  // The failure branch offers the operator's booking page and no grid.
  assert.match(src, /مقدرناش نقرا خريطة المقاعد دلوقتي/)
  assert.match(src, /الحجز على موقع الشركة/)
  // Digits go through the one place that decides digit shape (src/utils/digits.js): a component that converts them
  // itself is the rule this test's sibling guards.
  assert.match(src, /latinDigits\(cell\.no\)/)
  assert.ok(!/replace\(\/\\d\/g/.test(src), 'the component converts digits by hand again')
})

test('the server keeps the position fields the operator sends', () => {
  const server = fs.readFileSync(new URL('../server/_liveBus.js', import.meta.url), 'utf8')
  assert.match(server, /x: Number\.isFinite\(row\?\.PosX\) \? row\.PosX : null/)
  assert.match(server, /y: Number\.isFinite\(row\?\.PosY\) \? row\.PosY : null/)
})
