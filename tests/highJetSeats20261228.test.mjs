// 28 Dec 2026: High Jet was on the "does not return seats" list, and it was not the operator's fault.
//
// A live probe of trips.php that day answered `available_seats: 45` on a scheduled Cairo-Hurghada trip. The reader
// wrote `seatsAvailable: null` on all 11 of High Jet's rows for 28 December, because the field it read was never there -
// the operator publishes `available_seats`, and the reader was written against a name nobody uses. So the row said
// "unknown" about a number the operator had just handed over, and the answer to Ahmed's 11 December question ("seat
// counts for every operator") read as if High Jet could not answer at all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { highJetSeats } from '../scripts/transport-fetch.mjs'

const script = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')

test('a trip that publishes available_seats answers with that number', () => {
  assert.equal(highJetSeats({ available_seats: 45 }), 45)
  assert.equal(highJetSeats({ available_seats: 0 }), 0, 'a sold-out trip is zero, not unknown')
  assert.equal(highJetSeats({ available_seats: '12' }), 12, 'the API has answered numbers as strings before')
})

test('a trip with no seat field stays unknown instead of becoming zero', () => {
  // The rule that matters: null and 0 are different answers. A missing field is "we do not know", and writing 0 there
  // would tell a traveller a bus is sold out when nobody said so.
  assert.equal(highJetSeats({}), null)
  assert.equal(highJetSeats({ available_seats: null }), null)
  assert.equal(highJetSeats({ available_seats: 'many' }), null)
  assert.equal(highJetSeats(null), null)
})

test('the reader asks for the field the operator actually publishes', () => {
  assert.match(script, /export function highJetSeats\(trip\)/)
  assert.match(script, /trip\?\.available_seats/)
  assert.match(script, /const tripSeats = highJetSeats\(t\)/)
})

test('the row carries the seats it summed, and one trip counts once per pair', () => {
  assert.match(script, /agg\.seats \+= seats/)
  assert.match(script, /seatsAvailable: agg\.seatTrips > 0 \? agg\.seats : null/)
  assert.match(script, /const first = !pairsThisTrip\.has\(key\)/)
  assert.doesNotMatch(script, /seatsAvailable: null,\n      serviceClass: null,/, 'the hard-coded null is gone')
})
