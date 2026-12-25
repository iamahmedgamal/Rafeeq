// A reference may not pass for a day that confirmed it when the day itself reads incomplete.
//
// 25 Dec 2026: meta.busesBaseline said {rows:735, assets:91, day:"2026-12-26", provisional:false} while
// sets["2026-12-26"].complete was false - the baseline had been advanced under a rule that did not see the operator
// networks. A reference that names a day the rule now calls short is still the widest day the index has, so it stays
// the reference; it just stops claiming a complete day confirmed it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { markDaysComplete } from '../scripts/dayBaseline.mjs'

const GJ = 'Go Bus'
const day = (count, rowsEach = 3) => ({
  total: count * rowsEach,
  origins: Array.from({ length: count }, (_, i) => ({ operator: GJ, origin: `${GJ}-${i}`, rows: rowsEach })),
  complete: false,
})

test('a stored baseline naming an incomplete day is provisional, not confirmed', () => {
  const sets = { '2026-12-26': day(42) }
  const stored = { rows: 735, assets: 91, day: '2026-12-26', provisional: false, operators: { [GJ]: 42 } }
  const { baseline } = markDaysComplete({ days: sets, baseline: stored, rowsKey: 'total', covered: () => false })
  assert.equal(sets['2026-12-26'].complete, false)
  assert.equal(baseline.provisional, true, 'the baseline still says a complete day confirmed it')
})

test('a baseline a complete day does confirm stays confirmed', () => {
  const sets = { '2026-12-26': day(57) }
  const stored = { rows: 171, assets: 57, day: '2026-12-26', provisional: false, operators: { [GJ]: 57 } }
  const { baseline } = markDaysComplete({ days: sets, baseline: stored, rowsKey: 'total', covered: () => true })
  assert.equal(sets['2026-12-26'].complete, true)
  assert.equal(baseline.provisional, false)
})
