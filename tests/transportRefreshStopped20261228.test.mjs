// 28 Dec 2026: `refreshStopped` compared the newest day in the file with today, so at 00:05 the newest day was still
// yesterday's and the app said the update had stopped - every night, for the ~35 minutes before the 02:35 Cairo read
// lands. Main's rule: the question is not which date the newest day carries, it is whether the read that was due has
// happened. Two cases are the acceptance: an hour after midnight is healthy, six hours with no run is a warning.
import test from 'node:test'
import assert from 'node:assert/strict'
import { refreshStopped, indexRefreshStopped, readIsStale, EXPECTED_READ_CAIRO } from '../src/utils/transportPriceDates.js'

const DAYS = ['2026-12-27', '2026-12-28']
// The last successful read: 2026-12-28T08:21:41Z, which is 10:21 Cairo.
const LAST = '2026-12-28T08:21:41.276Z'
const at = iso => Date.parse(iso)

test('the read that is due is 02:35 Cairo', () => {
  assert.deepEqual(EXPECTED_READ_CAIRO, { hour: 2, minute: 35 })
})

test('an hour after midnight the refresh is healthy: today is not late yet', () => {
  assert.equal(refreshStopped(DAYS, { lastRunAt: LAST, now: at('2026-12-28T22:05:00Z') }), false, '00:05 Cairo on the 29th')
  assert.equal(refreshStopped(DAYS, { lastRunAt: LAST, now: at('2026-12-29T01:00:00Z') }), false, '03:00 Cairo, the read is still running')
})

test('six hours with no run is a warning: the read was due at 02:35 and its grace is spent', () => {
  assert.equal(refreshStopped(DAYS, { lastRunAt: LAST, now: at('2026-12-29T04:00:00Z') }), true, '06:00 Cairo on the 29th')
})

test('a read that landed after the due time clears the warning', () => {
  assert.equal(refreshStopped(['2026-12-28', '2026-12-29'], { lastRunAt: '2026-12-29T02:30:00Z', now: at('2026-12-29T04:00:00Z') }), false)
})

test('the index answers for itself, and the screen keeps its own 26-hour rule', () => {
  const stale = { buses: { dates: DAYS }, meta: { readFinishedAt: LAST } }
  assert.equal(indexRefreshStopped(stale, at('2026-12-28T22:05:00Z')), false, '00:05 Cairo: the read is not late yet')
  assert.equal(indexRefreshStopped(stale, at('2026-12-29T04:00:00Z')), true, '06:00 Cairo: the due read never landed')
  // The screen's warning is the 23 Dec 2026 rule and stays that way: the read is more than 26 hours old. It keys on
  // the read's own timestamp, so it has no midnight false alarm either - at 06:00 the read is 19.6 hours old and the
  // screen stays quiet, and it speaks at 26 hours. Tightening it to the due-read rule would move that to 05:35 and is
  // a separate decision, not part of removing the false alarm.
  assert.equal(readIsStale(stale, at('2026-12-28T22:05:00Z')), false, 'no midnight false alarm on the screen either')
  assert.equal(readIsStale(stale, at('2026-12-29T04:00:00Z')), false, '19.6 hours: under the screen rule')
  assert.equal(readIsStale(stale, at('2026-12-29T10:25:00Z')), true, '26 hours: the screen speaks')
})

test('a caller with no read time keeps the weaker date rule, and it still says stopped for an empty index', () => {
  assert.equal(refreshStopped([], '2026-12-21'), true, 'an empty index is a stopped refresh')
  assert.equal(refreshStopped(['2026-12-21'], '2026-12-21'), false, 'today is enough')
  assert.equal(refreshStopped(['2026-12-19', '2026-12-20'], '2026-12-21'), true, 'every day has passed')
})
