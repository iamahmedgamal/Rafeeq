import assert from 'node:assert/strict'
import test from 'node:test'
import {journeyStops} from '../scripts/transport-fetch.mjs'

// 20 Dec 2026: a train row carried only the two stations it was queried between, while the answer already carried the
// ordered route. These tests pin the two rules that make the stop list usable: the order comes from the route, and a
// station the catalogue cannot name is counted rather than quietly turned into something that looks like a name.

const nameOf = new Map([
  ['606534187276566625', 'القاهره'],
  ['606535383991189573', 'الجيزه'],
  ['606535383991189575', 'اسيوط'],
])

const trip = (ids) => ({
  steps: [{sequenceNumber: 0, route: ids.map(id => ({id}))}],
})

test('the stop list is the route in its own order, names from the catalogue', () => {
  assert.deepEqual(journeyStops(trip(['606534187276566625', '606535383991189573', '606535383991189575']), nameOf),
    ['القاهره', 'الجيزه', 'اسيوط'])
})

test('steps are walked in sequenceNumber order, not in the order the answer listed them', () => {
  const two = {
    steps: [
      {sequenceNumber: 1, route: [{id: '606535383991189575'}]},
      {sequenceNumber: 0, route: [{id: '606534187276566625'}, {id: '606535383991189573'}]},
    ],
  }
  assert.deepEqual(journeyStops(two, nameOf), ['القاهره', 'الجيزه', 'اسيوط'])
})

test('a station the catalogue does not name keeps its id and is counted', () => {
  const unnamed = new Set()
  const stops = journeyStops(trip(['606534187276566625', '999999999999999999']), nameOf, unnamed)
  assert.deepEqual(stops, ['القاهره', '999999999999999999'])
  assert.deepEqual([...unnamed], ['999999999999999999'])
})

test('a fully named route leaves the counter empty', () => {
  const unnamed = new Set()
  journeyStops(trip(['606534187276566625', '606535383991189573']), nameOf, unnamed)
  assert.equal(unnamed.size, 0)
})

test('an answer with no steps gives no stops, so the caller can fall back to the two ends', () => {
  assert.deepEqual(journeyStops({steps: []}, nameOf), [])
  assert.deepEqual(journeyStops({}, nameOf), [])
})
