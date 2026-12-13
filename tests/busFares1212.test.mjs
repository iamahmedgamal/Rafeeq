import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUS_FARE_COVERAGE as c } from '../src/data/busFareCoverage.js'

// This file used to pin the 2026-12-12 Go Bus set: its 56 chunk files, 1,005 rows, every row's own source query and
// both dates, and the coverage line built from those rows. That set was removed on 2026-12-13 because its travel date
// had passed, so those assertions went with it. What they protected is carried by the live sets now:
// tests/intercityBusImport.test.mjs checks every set's origins/rows/files, the index total against the per-set sums,
// and every row's own source query, dates, operator and published names. What remains here is the coverage study,
// which keeps its own read and travel dates and prints them on the screen as such.
const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))

test('the coverage line states what is covered and what is not, from the numbers the study was built with', () => {
  assert.equal(c.pairsPossible, c.stationsListed * (c.stationsListed - 1))
  assert.ok(c.pairsCovered > 0 && c.pairsCovered < c.pairsPossible)
  assert.ok(c.stationsSellable < c.stationsListed)
  assert.equal(c.readAt, '2026-12-08')
  assert.equal(c.travelDate, '2026-12-12')
  const src = readFileSync('src/components/BusLiveTrips.jsx', 'utf8')
  assert.match(src, /data-testid="bus-fare-coverage"/)
  assert.match(src, /BUS_FARE_COVERAGE\.pairsCovered/)
  assert.match(src, /BUS_FARE_COVERAGE\.readAt/)
  assert.match(src, /BUS_FARE_COVERAGE\.travelDate/)
  assert.match(src, /مش مغطى/)
  // The line dates itself with the study's own read and travel dates, so it never reads as a claim about another day,
  // and the set it describes is gone from the index: that removal is the point, not an accident.
  assert.ok(!idx.buses.dates.includes('2026-12-12'), 'the 2026-12-12 set was removed on 13 Dec 2026')
})
