import test from 'node:test'
import assert from 'node:assert/strict'
import { backfillBusesByDate, daysMissingFacts } from '/tmp/rafeeq/scripts/backfill-buses-by-date.mjs'

test('the backfill copies the day facts that are already in the file and invents nothing', () => {
  const index = {
    buses: { sets: { '2026-12-19': { total: 1272, complete: true }, '2026-12-21': { total: 1401, complete: true, readStartedAt: '2026-12-20T00:13:15.449Z' } } },
    meta: { sets: { busesByDate: { '2026-12-19': { travelDate: '2026-12-19', fetchedAt: '2026-12-18' }, '2026-12-21': { travelDate: '2026-12-21' } } } },
  }
  assert.deepEqual(daysMissingFacts(index), ['2026-12-19', '2026-12-21'])
  const { index: out, changed } = backfillBusesByDate(index)
  assert.equal(changed, 2)
  assert.equal(out.meta.sets.busesByDate['2026-12-19'].rows, 1272)
  assert.equal(out.meta.sets.busesByDate['2026-12-19'].complete, true)
  assert.equal(out.meta.sets.busesByDate['2026-12-19'].fetchedAt, '2026-12-18', 'the read date was overwritten')
  assert.equal(out.meta.sets.busesByDate['2026-12-21'].rows, 1401)
  assert.equal(out.meta.sets.busesByDate['2026-12-21'].readStartedAt, '2026-12-20T00:13:15.449Z')
  assert.deepEqual(daysMissingFacts(out), [])
  // Running it twice changes nothing: a build step that reruns must not keep rewriting the file.
  assert.equal(backfillBusesByDate(out).changed, 0)
})
