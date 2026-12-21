import test from 'node:test'
import assert from 'node:assert/strict'
import { sameInstant } from '../scripts/transportWindows.mjs'

// 21 December 2026: the 22 December train set carried readStartedAt = readFinishedAt = 06:40:00, a number copied from
// the patch instead of a measured read window. The screen prints the day, so nobody saw it; the record was false.
test('a read window that starts and ends at the same instant is not a window', () => {
  assert.equal(sameInstant({ readStartedAt: '2026-12-21T06:40:00+02:00', readFinishedAt: '2026-12-21T06:40:00+02:00' }), true)
  assert.equal(sameInstant({ readStartedAt: '2026-12-21T01:46:11.847Z', readFinishedAt: '2026-12-21T02:51:24.689Z' }), false)
  // a set that carries no window at all is not this defect: the check stays silent rather than inventing one
  assert.equal(sameInstant({ rows: 10 }), false)
  assert.equal(sameInstant({ readStartedAt: '2026-12-21T06:40:00+02:00' }), false)
  assert.equal(sameInstant(null), false)
})
