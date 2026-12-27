// 27 Dec 2026 (main): «كامل» is judged on the day's CORE - the 100 baseline origins - not on the operator's whole
// published network. The tail beyond the core is read weekly and is an improvement, never a gap: a station the core
// does not carry cannot hold the flag false for ever, and a missing core station still does.
import test from 'node:test'
import assert from 'node:assert/strict'
import { markBusDayComplete } from '../scripts/transport-fetch.mjs'

const set = (origins) => ({
  complete: false,
  total: origins.length * 3,
  origins: origins.map((origin, i) => ({ operator: 'Go Bus', origin, rows: 3, file: `bus-${i}.json` })),
})
const run = (origins, { network, networkCore }) => {
  const sets = { '2026-12-28': set(origins) }
  markBusDayComplete(sets, ['Go Bus'], null, { network, networkCore })
  return sets['2026-12-28'].complete
}

test('a day that read its whole core is complete even though the operator serves more', () => {
  // The operator publishes 57 stations; the core is the 30 the day is judged on, and every one of them was read.
  assert.equal(run(['A', 'B', 'C'], { network: { 'Go Bus': 57 }, networkCore: { 'Go Bus': 3 } }), true)
})

test('a missing core station still holds the day false', () => {
  assert.equal(run(['A', 'B'], { network: { 'Go Bus': 57 }, networkCore: { 'Go Bus': 3 } }), false)
})

test('a tail row never counts as coverage for a core station', () => {
  // The core is 3 stations, the day holds 2 of them plus one tail station marked `tail`: the count that decides is 2.
  const sets = { '2026-12-28': set(['A', 'B']) }
  sets['2026-12-28'].origins.push({ operator: 'Go Bus', origin: 'Z', rows: 4, file: 'bus-z.json', tail: true })
  markBusDayComplete(sets, ['Go Bus'], null, { network: { 'Go Bus': 57 }, networkCore: { 'Go Bus': 3 } })
  assert.equal(sets['2026-12-28'].complete, false)
})

test('with no core recorded, the operator network is the yardstick, exactly as before', () => {
  assert.equal(run(['A', 'B', 'C'], { network: { 'Go Bus': 3 } }), true)
  assert.equal(run(['A', 'B', 'C'], { network: { 'Go Bus': 57 } }), false)
})
