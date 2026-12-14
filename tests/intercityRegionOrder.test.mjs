import test from 'node:test'
import assert from 'node:assert/strict'
import { INTERCITY_BUSES } from '../src/data/transit.js'
import { orderBusesByFare, busHasDocumentedFare } from '../src/utils/busFareOrder.js'

// Inside a region the grid opens on the lines whose fare was read most recently, so a person scrolling a
// region does not meet a card with no price before a card that has one. The catalog order still leads with
// rows that carry no fare, which is why the region list orders them before it renders.
test('the intercity catalog order starts with lines that carry no fare', () => {
  // Six rows lead the catalog now: the GoBus lines that used to sit here lost their fare on 9 Dec because no
  // page publishes it, and the eight Super Jet lines with no official source left the catalog on 14 Dec, so the
  // fare-less block in front shrank from ten to six. The property is asserted beside the snapshot so a reshuffle
  // that keeps the shape still passes.
  const firstDocumented = INTERCITY_BUSES.findIndex(busHasDocumentedFare)
  assert.equal(firstDocumented, 6)
  assert.ok(INTERCITY_BUSES.slice(0, firstDocumented).every(row => !busHasDocumentedFare(row)))
})

test('ordering a region puts every documented fare above the lines without one', () => {
  const ordered = orderBusesByFare(INTERCITY_BUSES)
  const firstUndocumented = ordered.findIndex(row => !busHasDocumentedFare(row))
  assert.ok(firstUndocumented > 0, 'no documented fare at the top')
  assert.ok(ordered.slice(firstUndocumented).every(row => !busHasDocumentedFare(row)), 'a line with a fare sits below a line without one')
  assert.equal(ordered.length, INTERCITY_BUSES.length)
  assert.deepEqual([...ordered].sort((a, b) => INTERCITY_BUSES.indexOf(a) - INTERCITY_BUSES.indexOf(b)), INTERCITY_BUSES)
})
