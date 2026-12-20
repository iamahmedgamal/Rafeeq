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
// The set's dates live in the fixture the builder writes (tests/fixtures/transportSetDates.json), not here.
const setDates = JSON.parse(readFileSync('tests/fixtures/transportSetDates.json', 'utf8'))

test('the coverage line states what is covered and what is not, from the numbers the study was built with', () => {
  assert.equal(c.pairsPossible, c.stationsListed * (c.stationsListed - 1))
  assert.ok(c.pairsCovered > 0 && c.pairsCovered < c.pairsPossible)
  assert.ok(c.stationsSellable < c.stationsListed)
  // Recomputed 16 Dec 2026 from the Go Bus read of the 2026-12-16 travel date, the one travel day that operator appears
  // on. The denominators stay the operator's own station list, dated separately, so a stale list cannot masquerade as a
  // count of our rows.
  // The study is dated to the set it was built from - 19 December, read 18 December - not to whichever day the section
  // opens on now: the fixture follows the default day, and on 20 Dec 2026 that moved to today.
  assert.equal(c.readAt, idx.buses.sets[c.travelDate].fetchedAt)
  assert.equal(c.readAt, idx.buses.sets[c.travelDate].fetchedFrom)
  // The study's own travel day, not the day the section opens on: the fixture follows the default, which moved to today.
  assert.equal(c.stationsListedReadAt, '2026-12-08')
  assert.ok(idx.buses.dates.includes(c.travelDate), 'the coverage line dates itself to a travel day the index holds')
  // the covered count is the priced pairs of that day's own rows, so it cannot drift from the data
  const set = idx.buses.sets[c.travelDate]
  const rows = set.origins.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/bus/${o.file}`, 'utf8')))
  const gb = rows.filter(r => r.operator === c.operator)
  assert.equal(gb.length, c.rows, 'rows: ' + gb.length)
  assert.equal(new Set(gb.map(r => r.originAr + '\u0000' + r.destinationAr)).size, c.pairsCovered, 'pairs covered')
  assert.equal(Math.min(...gb.map(r => r.startFrom)), c.fareMinEgp)
  assert.equal(Math.max(...gb.map(r => r.startFrom)), c.fareMaxEgp)
  assert.equal(new Set(gb.map(r => r.serviceClass)).size, c.classes)
  const src = readFileSync('src/components/BusLiveTrips.jsx', 'utf8')
  assert.match(src, /data-testid="bus-fare-coverage"/)
  assert.match(src, /BUS_FARE_COVERAGE\.pairsCovered/)
  assert.match(src, /BUS_FARE_COVERAGE\.readAt/)
  assert.match(src, /BUS_FARE_COVERAGE\.travelDate/)
  assert.match(src, /BUS_FARE_COVERAGE\.stationsListedReadAt/, 'the station-list date is printed too')
  assert.match(src, /مش مغطى/)
  // The line dates itself with the study's own read and travel dates, so it never reads as a claim about another day,
  // and the set it describes is gone from the index: that removal is the point, not an accident.
  assert.ok(!idx.buses.dates.includes('2026-12-12'), 'the 2026-12-12 set was removed on 13 Dec 2026')
})
