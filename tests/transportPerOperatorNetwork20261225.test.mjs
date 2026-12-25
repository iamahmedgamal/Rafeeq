// A day is whole only when every operator reached its OWN network.
//
// 25 Dec 2026 was published complete with Go Bus at 41 origins against 52 the day before, because the yardstick was
// "the widest day in the window" and that day had left the window. The floor now comes from each operator's own
// sellable-station count, read from the source at read time (meta.busesNetwork), not from a number in the code.
import test from 'node:test'
import assert from 'node:assert/strict'
import { markBusDayComplete } from '../scripts/transport-fetch.mjs'

const SJ = 'Super Jet (Arab Union for Land Transport)'
const GJ = 'Go Bus'
const HJ = 'High Jet'
const BB = 'Blue Bus'
const OPERATORS = [SJ, GJ, HJ, BB]
const NETWORK = { [SJ]: 56, [GJ]: 57, [HJ]: 7, [BB]: 3 }

const day = (perOperator, rowsEach = 3) => ({
  total: Object.values(perOperator).reduce((n, v) => n + v * rowsEach, 0),
  origins: Object.entries(perOperator).flatMap(([operator, n]) =>
    Array.from({ length: n }, (_, i) => ({ operator, origin: `${operator}-${i}`, rows: rowsEach }))),
  complete: false,
})

test('a day that meets the old 123 floor with the wrong distribution is not a whole day', () => {
  // 123 origins in total - the old floor is met - but Go Bus is at 40 of its 57: the per-operator rule is the only one
  // that sees it.
  const sets = { '2026-12-26': day({ [SJ]: 56, [GJ]: 40, [HJ]: 7, [BB]: 20 }) }
  markBusDayComplete(sets, OPERATORS, null, { network: NETWORK })
  assert.equal(sets['2026-12-26'].complete, false, '18 of 57 passed: the per-operator floor is not applied')
})

test('every operator at its own count is a whole day', () => {
  const sets = { '2026-12-27': day({ [SJ]: 56, [GJ]: 57, [HJ]: 7, [BB]: 3 }) }
  markBusDayComplete(sets, OPERATORS, null, { network: NETWORK })
  assert.equal(sets['2026-12-27'].complete, true)
})

test('rows carried from an earlier read are not an asset of this day', () => {
  const sets = { '2026-12-26': day({ [SJ]: 56, [GJ]: 18, [HJ]: 7, [BB]: 3 }) }
  // The 18 Go Bus origins are carried over, not read for this date: the operator did not answer at all.
  sets['2026-12-26'].carried = sets['2026-12-26'].origins.filter(o => o.operator === GJ).map(o => o.origin)
  markBusDayComplete(sets, OPERATORS, null, { network: NETWORK })
  assert.equal(sets['2026-12-26'].complete, false, 'carried rows were counted as a read of today')
})

test('without a network map the rule still needs every operator present', () => {
  const sets = { '2026-12-26': day({ [SJ]: 56, [GJ]: 18, [HJ]: 7 }) }
  markBusDayComplete(sets, OPERATORS, null, { minAssets: 0 })
  assert.equal(sets['2026-12-26'].complete, false)
})
