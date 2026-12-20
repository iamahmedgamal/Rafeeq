// The index's metadata has to say the same thing the rows do.
//
// Two gaps found by a data check on 20 Dec 2026: a bus day whose origin entries named no operator while its rows did,
// and train rows that carried the day they were read but not the moment, on a set that recorded the moment.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readMoment } from '../scripts/backfill-train-fetched-iso.mjs'

const index = () => JSON.parse(readFileSync('public/data/transport-prices.index.json', 'utf8'))

test('a read moment is the finish, then the start, and nothing when neither was recorded', () => {
  assert.equal(readMoment({ readStartedAt: '2026-12-20T01:21:12+02:00', readFinishedAt: '2026-12-20T01:39:14+02:00' }), '2026-12-20T01:39:14+02:00')
  assert.equal(readMoment({ readFinishedAt: '2026-12-20T00:53+02:00' }), '2026-12-20T00:53+02:00')
  assert.equal(readMoment({ readStartedAt: '2026-12-20T01:21:12+02:00' }), '2026-12-20T01:21:12+02:00')
  // No clock recorded means no time published: the day stays and nothing is invented.
  assert.equal(readMoment({ fetchedAt: '2026-12-18' }), '')
  assert.equal(readMoment(null), '')
})

test('every bus origin entry names its operator, on every day the index holds', () => {
  const idx = index()
  for (const [date, set] of Object.entries(idx.buses.sets || {})) {
    for (const origin of set.origins || []) {
      assert.ok(origin.operator, `${date} origin ${origin.file} names no operator`)
    }
  }
})

test('a train row carries the moment its set recorded, and none when the set recorded none', () => {
  const idx = index()
  const sets = idx.meta.sets.trainsByDate || {}
  for (const [date, set] of Object.entries(sets)) {
    if (!set.readStartedAt && !set.readFinishedAt) {
      assert.equal(set.fetchedAtIso, undefined, `${date} invented a read moment`)
      continue
    }
    assert.match(String(set.fetchedAtIso), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, `${date} set has no ISO read moment`)
    const first = set.files?.[0]
    if (!first) continue
    const rows = JSON.parse(readFileSync(`public/data/transportPrices/train/${first.name}`, 'utf8'))
    for (const row of rows) {
      assert.equal(row.priceFetchedAtIso, set.fetchedAtIso, `${date} row without the set's moment`)
      // The day is still the day: a date does not become a clock.
      assert.match(String(row.priceFetchedAt), /^\d{4}-\d{2}-\d{2}$/, `${date} row lost its read day`)
    }
  }
})
