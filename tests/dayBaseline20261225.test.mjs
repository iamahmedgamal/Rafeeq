// 25 December 2026: the bus completeness flag was computed against "the widest day in the index". The index carries a
// two-day window, so when the wide day (1,424 rows over 100 origins) left the window, the widest day became the short
// one (670 rows over 89) and 670 >= 90% of 670 flipped the flag to complete without a single row moving. These cases
// pin the fix: the reference is stored, it never moves down, and a day is judged against it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { markDaysComplete, baselineFromWindow } from '../scripts/dayBaseline.mjs'
import { busCompletenessProblems } from '../scripts/busCompleteness.mjs'

const day = (rows, origins) => ({ total: rows, origins: Array.from({ length: origins }, (_, i) => ({ operator: `op${i}`, origin: `o${i}`, rows: 1 })) })
const baseline = { rows: 1424, assets: 100, day: '2026-12-24', provisional: false }

test('a short day is not complete against the baseline, even when it is the widest day in the window', () => {
  const sets = { '2026-12-25': day(670, 89) }
  const { baseline: advanced } = markDaysComplete({ days: sets, baseline })
  assert.equal(sets['2026-12-25'].complete, false)
  assert.equal(advanced.rows, 1424, 'a short day must not lower the reference')
})

test('the flag does not flip when the wide day leaves the window', () => {
  const withWide = { '2026-12-24': day(1424, 100), '2026-12-25': day(670, 89) }
  markDaysComplete({ days: withWide, baseline })
  assert.equal(withWide['2026-12-25'].complete, false)
  const withoutWide = { '2026-12-25': day(670, 89) }
  markDaysComplete({ days: withoutWide, baseline })
  assert.equal(withoutWide['2026-12-25'].complete, false, 'the flag turned complete because the yardstick moved')
})

test('a full day is complete and becomes the new reference', () => {
  const sets = { '2026-12-26': day(1500, 104) }
  const { baseline: advanced } = markDaysComplete({ days: sets, baseline })
  assert.equal(sets['2026-12-26'].complete, true)
  assert.deepEqual({ rows: advanced.rows, assets: advanced.assets, day: advanced.day }, { rows: 1500, assets: 104, day: '2026-12-26' })
})

test('a short day never lowers the reference, and a later short day is still judged against the high one', () => {
  const first = { '2026-12-26': day(1500, 104) }
  const advanced = markDaysComplete({ days: first, baseline }).baseline
  const next = { '2026-12-27': day(600, 80) }
  const after = markDaysComplete({ days: next, baseline: advanced }).baseline
  assert.equal(next['2026-12-27'].complete, false)
  assert.equal(after.rows, 1500)
})

test('with no stored baseline the widest day stands in, marked provisional', () => {
  const sets = { '2026-12-24': day(1424, 100), '2026-12-25': day(670, 89) }
  const fromWindow = baselineFromWindow(sets)
  assert.equal(fromWindow.provisional, true)
  assert.equal(fromWindow.rows, 1424)
  const { baseline: advanced } = markDaysComplete({ days: sets })
  assert.equal(sets['2026-12-24'].complete, true)
  assert.equal(sets['2026-12-25'].complete, false)
  assert.equal(advanced.provisional, false, 'the first real complete day confirms the reference')
})

test('the morning message measures against the same reference as the flag', () => {
  const sets = { '2026-12-25': { ...day(670, 89), complete: false } }
  const problems = busCompletenessProblems(sets, { require: true, baseline })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /670 rows over 89 origins against 1424 rows/)
  assert.match(problems[0], /2026-12-24/)
})
