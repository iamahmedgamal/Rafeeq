import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applyBusCompleteness } from '../scripts/transport-fetch.mjs'

// High Jet was invisible for a day and a half. Its trips answer sends boarding_stop_name and alighting_stop_name as
// null on every trip, so the reader built no rows, and a zero-row answer was written up as "keptPrevious" - the day
// looked like a company that had not been read rather than a company that runs and could not be named. Measured live on
// 20 Dec 2026: trips.php answered 200 with scheduled trips on 20 and 21 December, routes.php names every route stop, and
// stops.php alone does not (it lists seven city stops, not the route stops the trips point at).
const script = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')

test('stop names come from the route endpoint, which is the only answer that carries them', () => {
  assert.match(script, /routes: "https:\/\/www\.new\.highjet-eg\.com\/api\/routes\.php"/)
  assert.match(script, /route_stop_id/)
  assert.match(script, /routeStops\.set/)
})

test('a fare band price is a fare only when it is a real share of the trip base price', () => {
  assert.match(script, /const HIGHJET_FARE_SHARE = 0\.1;/)
  assert.match(script, /price < floor/)
  // Route 3 published 3, 2 and 1 EGP for Cairo-Hurghada while its base_price said 425: those bands are counted, not
  // written as fares, and the trip still carries its published whole-route price.
  assert.match(script, /tripsWithNoBand/)
})

test('a day is judged without a company whose own answer says it runs nothing that day', () => {
  // Four origins against the sellable-station floor (123) would fail on the floor, not on the operator rule this test
  // is about: the floor is pinned in tests/transportFloorProvisional20261225.test.mjs.
  const index = {
    buses: { dates: ['2026-12-21'], total: 1400, sets: { '2026-12-21': { total: 1400, complete: false, origins: [
      { operator: 'Go Bus', origin: 'a', rows: 350 },
      { operator: 'Super Jet (Arab Union for Land Transport)', origin: 'b', rows: 350 },
      { operator: 'Blue Bus', origin: 'c', rows: 350 },
      { operator: 'High Jet', origin: 'd', rows: 350 },
    ] } } },
    meta: { sets: { busesByDate: { '2026-12-21': { complete: false } } }, sources: { '2026-12-21': {} } },
  }
  applyBusCompleteness(index, '2026-12-21', { minAssets: 0 })
  assert.equal(index.buses.sets['2026-12-21'].complete, true, 'all four operators present')
  // The same day with High Jet recorded absent by its own statement: still complete, because the company runs nothing.
  index.buses.sets['2026-12-21'].origins = index.buses.sets['2026-12-21'].origins.filter(o => o.operator !== 'High Jet')
  index.meta.sources['2026-12-21'].highjet = { rows: 0, done: true, absent: { why: 'the operator published no trips for this day', evidence: 'https://example' } }
  applyBusCompleteness(index, '2026-12-21', { minAssets: 0 })
  assert.equal(index.buses.sets['2026-12-21'].complete, true, 'an absence with evidence is not a gap')
  assert.equal(index.meta.sets.busesByDate['2026-12-21'].complete, true, 'the map the parser reads follows the set')
})

test('a company that simply did not answer leaves the day incomplete', () => {
  const index = {
    buses: { dates: ['2026-12-21'], total: 1050, sets: { '2026-12-21': { total: 1050, complete: false, origins: [
      { operator: 'Go Bus', origin: 'a', rows: 350 },
      { operator: 'Super Jet (Arab Union for Land Transport)', origin: 'b', rows: 350 },
      { operator: 'Blue Bus', origin: 'c', rows: 350 },
    ] } } },
    meta: { sets: { busesByDate: { '2026-12-21': { complete: false } } }, sources: { '2026-12-21': { highjet: { rows: 0, done: false, keptPrevious: true } } } },
  }
  applyBusCompleteness(index, '2026-12-21', { minAssets: 0 })
  assert.equal(index.buses.sets['2026-12-21'].complete, false, 'no absence statement, no complete day')
})
