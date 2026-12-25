// 25 December 2026 (main): a day that came back short stayed short forever, because the read is always "tomorrow in
// Cairo" and nothing ever went back for it. 26 December was published at 538 rows over 66 origins and the next run
// would have read the 27th. These cases pin the recovery: short days are re-read, the number of them is bounded, the
// gate only fails on the day the run read, and the fallback reference is a real floor rather than a two-day window.
import test from 'node:test'
import assert from 'node:assert/strict'
import { planReadDays, MAX_EXTRA_DAYS } from '../scripts/readPlan.mjs'
import { busCompletenessProblems } from '../scripts/busCompleteness.mjs'
import { BUS_ASSETS_FLOOR } from '../scripts/dayBaseline.mjs'

const day = origins => ({ total: origins * 6, origins: Array.from({ length: origins }, (_, i) => ({ operator: 'op', origin: `o${i}`, rows: 6 })) })
const index = (sets, baseline) => ({ meta: baseline ? { busesBaseline: baseline } : {}, buses: { sets } })

test('a day short of the baseline assets is added to the read plan', () => {
  const idx = index({ '2026-12-25': day(100), '2026-12-26': day(66) }, { rows: 1424, assets: 100, day: '2026-12-24' })
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-27', index: idx }), ['2026-12-27', '2026-12-26'])
})

test('a full day is not re-read, and the extras are capped at two, newest first', () => {
  const idx = index({
    '2026-12-25': day(100),
    '2026-12-26': day(66),
    '2026-12-24': day(70),
    '2026-12-23': day(60),
  }, { rows: 1424, assets: 100, day: '2026-12-22' })
  const planned = planReadDays({ tomorrow: '2026-12-27', index: idx })
  assert.equal(planned.length, 1 + MAX_EXTRA_DAYS)
  assert.deepEqual(planned, ['2026-12-27', '2026-12-26', '2026-12-24'], 'the newest short days first, the full one skipped')
})

test('with no stored baseline the floor is the station network (123), not the widest day in a two-day window', () => {
  assert.equal(BUS_ASSETS_FLOOR, 123)
  const idx = index({ '2026-12-25': day(89), '2026-12-26': day(66) })
  // 89 was the widest day in the window, and it is still short: the plan re-reads both.
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-27', index: idx }), ['2026-12-27', '2026-12-26', '2026-12-25'])
})

test('the gate fails on the day this run read and warns about an older short day', () => {
  const sets = { '2026-12-26': { ...day(66), complete: false }, '2026-12-25': { ...day(89), complete: false } }
  const baseline = { rows: 1424, assets: 100, day: '2026-12-24' }
  const asReadDay = busCompletenessProblems(sets, { require: true, baseline, requireDay: '2026-12-26' })
  assert.equal(asReadDay.length, 2)
  const readDayLine = asReadDay.find(line => line.includes('2026-12-26'))
  const oldDayLine = asReadDay.find(line => line.includes('2026-12-25'))
  assert.ok(!readDayLine.startsWith('WARNING '), 'the day the run read must fail')
  assert.ok(oldDayLine.startsWith('WARNING '), 'an older short day is a warning even when a newer one fails')
  const asOldDay = busCompletenessProblems(sets, { require: true, baseline, requireDay: '2026-12-27' })
  assert.ok(asOldDay.every(line => line.startsWith('WARNING ')), 'a day this run did not read must not fail it')
})
