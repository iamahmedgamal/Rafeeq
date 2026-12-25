// The 123-station floor has to survive the merge with the per-operator floor.
//
// Two branches fixed the same line from opposite sides: one made the fallback reference carry the sellable-station
// count (123), the other made the floor the reference's own assets minus operators that said they run nothing (instead
// of `min(assets, wanted.length)`, which collapsed to four). Merged naively, the per-operator sum of a single day (89)
// replaces the network count and the dead floor comes back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { markBusDayComplete } from '../scripts/transport-fetch.mjs'
import { BUS_ASSETS_FLOOR } from '../scripts/dayBaseline.mjs'

const OPERATORS = ['Super Jet (Arab Union for Land Transport)', 'Go Bus', 'High Jet', 'Blue Bus']

function day(total, perOperator) {
  const origins = []
  for (const [operator, n] of Object.entries(perOperator)) {
    for (let i = 0; i < n; i += 1) origins.push({ operator, origin: `${operator}-${i}`, rows: 1 })
  }
  return { total, origins, complete: false }
}

test('a day with 89 origins is not complete while the reference is provisional', () => {
  const sets = {
    '2026-12-25': day(670, { 'Super Jet (Arab Union for Land Transport)': 41, 'Go Bus': 41, 'High Jet': 4, 'Blue Bus': 3 }),
    '2026-12-26': day(538, { 'Super Jet (Arab Union for Land Transport)': 41, 'Go Bus': 18, 'High Jet': 4, 'Blue Bus': 3 }),
  }
  assert.equal(sets['2026-12-25'].origins.length, 89)
  const { baseline } = markBusDayComplete(sets, OPERATORS, null)
  assert.equal(baseline.provisional, true)
  assert.ok(baseline.assets >= BUS_ASSETS_FLOOR, `the provisional reference does not carry the network floor: ${baseline.assets}`)
  assert.equal(sets['2026-12-25'].complete, false, '89 origins passed as whole: the per-operator sum swallowed the 123 floor')
  assert.equal(sets['2026-12-26'].complete, false)
})

test('a day that holds the whole network is complete', () => {
  const origins = []
  for (let i = 0; i < 123; i += 1) origins.push({ operator: OPERATORS[i % 4], origin: `s${i}`, rows: 5 })
  const sets = { '2026-12-27': { total: 615, origins, complete: false } }
  markBusDayComplete(sets, OPERATORS, null)
  assert.equal(sets['2026-12-27'].complete, true)
})

test('a stored baseline uses its own operator detail, not the network count', () => {
  const sets = { '2026-12-27': day(600, { 'Go Bus': 40, 'Super Jet (Arab Union for Land Transport)': 41, 'High Jet': 4, 'Blue Bus': 3 }) }
  const stored = { rows: 600, assets: 88, origins: [], operators: { 'Go Bus': 40, 'Super Jet (Arab Union for Land Transport)': 41, 'High Jet': 4, 'Blue Bus': 3 }, day: '2026-12-26' }
  markBusDayComplete(sets, OPERATORS, stored)
  // 88 origins in the stored reference and 88 in the day: complete on assets, and the rows match too.
  assert.equal(sets['2026-12-27'].complete, true)
})
