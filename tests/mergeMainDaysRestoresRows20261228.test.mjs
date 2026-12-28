// 28 Dec 2026: the 2026-12-29 read finished its operators and the publish was still refused.
//
// The guard's words were "the snapshot holds 0 rows and origin/main held 615 for the same day", and the day it named
// was 27 - a day the read never touched. The merge that is supposed to keep main's days only filled days the snapshot
// was MISSING. On that run the day was not missing: the read prunes a day that has passed and the sync rebuilds the
// bundle from the day's own files, so 27 was still a key, holding nothing. And 28 came back at 992 against main's 996,
// because four rows had been written straight into the index and had no chunk files behind them.
//
// So the rule the file already stated - "whatever day main publishes stays in the snapshot, and the day this run read
// is the only one that changes" - is tested here for the two shapes that were not covered: a day that lost its rows,
// and the day that was read, which must keep its own numbers even when main's are bigger.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeDays } from '../scripts/merge-main-days.mjs'

const doc = ({ buses = {}, trains = {}, busMeta = {}, trainMeta = {} } = {}) => {
  const sets = (rows) => Object.fromEntries(Object.entries(rows).map(([day, value]) => [day, typeof value === 'number' ? { rows: value } : value]))
  const busSets = sets(buses)
  const trainSets = sets(trains)
  const days = (o) => Object.keys(o).sort()
  return {
    buses: { sets: busSets, dates: days(busSets), total: Object.values(busSets).reduce((n, s) => n + (Number(s?.rows) || 0), 0) },
    trains: { sets: trainSets, dates: days(trainSets), total: Object.values(trainSets).reduce((n, s) => n + (Number(s?.rows) || 0), 0) },
    meta: { sets: { busesByDate: sets(busMeta), trainsByDate: sets(trainMeta) } },
  }
}

test('a day main publishes that came back empty gets main rows back, and the record follows', () => {
  const main = doc({ buses: { '2026-12-27': 615, '2026-12-28': 996 }, trains: { '2026-12-27': 19913 }, busMeta: { '2026-12-27': 615 } })
  const snapshot = doc({ buses: { '2026-12-27': { rows: null, origins: [] }, '2026-12-28': 992, '2026-12-29': 429 }, busMeta: { '2026-12-27': { rows: null } } })
  const { index, added, restored } = mergeDays(main, snapshot, { readDay: '2026-12-29' })
  assert.deepEqual(added, ['trains 2026-12-27'], 'only the absent day is added')
  assert.deepEqual(restored, ['buses 2026-12-27 (0 -> 615)', 'buses 2026-12-28 (992 -> 996)'], 'the two days that lost rows are named with both numbers')
  assert.equal(index.buses.sets['2026-12-27'].rows, 615)
  assert.equal(index.buses.sets['2026-12-28'].rows, 996)
  assert.deepEqual(index.meta.sets.busesByDate['2026-12-27'], { rows: 615 }, 'an empty record is replaced, not kept beside the restored set')
  assert.equal(index.buses.total, 615 + 996 + 429, 'the total follows the days it now holds')
})

test('the day this run read keeps its own numbers even when main carries more', () => {
  const main = doc({ buses: { '2026-12-29': 996 } })
  const snapshot = doc({ buses: { '2026-12-29': 429 } })
  const { index, restored } = mergeDays(main, snapshot, { readDay: '2026-12-29' })
  assert.deepEqual(restored, [], 'a short read is a fact about the read, not something to paper over')
  assert.equal(index.buses.sets['2026-12-29'].rows, 429, 'the read day is the one day that changes')
})

test('with no day named, a day that lost its rows is left alone: the old behaviour is not widened by accident', () => {
  const main = doc({ buses: { '2026-12-27': 615 } })
  const snapshot = doc({ buses: { '2026-12-27': { rows: null } } })
  const { index, added, restored } = mergeDays(main, snapshot)
  assert.deepEqual(added, [])
  assert.deepEqual(restored, [])
  assert.equal(index.buses.sets['2026-12-27'].rows, null)
})

test('merging twice changes nothing the second time', () => {
  const main = doc({ buses: { '2026-12-27': 615, '2026-12-28': 996 }, busMeta: { '2026-12-27': 615, '2026-12-28': 996 } })
  const snapshot = doc({ buses: { '2026-12-27': { rows: null }, '2026-12-28': 992, '2026-12-29': 429 } })
  const once = mergeDays(main, snapshot, { readDay: '2026-12-29' })
  const twice = mergeDays(main, once.index, { readDay: '2026-12-29' })
  assert.deepEqual(twice.added, [])
  assert.deepEqual(twice.restored, [], 'a restored day is not restored again')
  assert.deepEqual(twice.index.buses.sets, once.index.buses.sets)
})
