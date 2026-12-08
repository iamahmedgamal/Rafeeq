import test from 'node:test'
import assert from 'node:assert/strict'
import { TRIP_LOG_LIMIT, appendTripLog, tripLogCount, tripLogTotal } from '../src/utils/tripLog.js'

test('the log keeps the newest trips and reports what it dropped', () => {
  let logs = []
  for (let i = 0; i < TRIP_LOG_LIMIT + 2; i++) logs = appendTripLog(logs, { id: 'tr' + i, cost: 10 }).logs
  assert.equal(logs.length, TRIP_LOG_LIMIT)
  assert.equal(logs[0].id, 'tr' + (TRIP_LOG_LIMIT + 1), 'newest first')
  const { dropped } = appendTripLog(logs, { id: 'new', cost: 7 })
  assert.equal(dropped[0].id, 'tr2', 'the oldest row is the one that leaves')
  assert.equal(logs[logs.length - 1].id, 'tr2', 'it was the last row of the kept list')
  assert.equal(dropped.length, 1)
})

test('money that leaves the list stays in the total', () => {
  const archived = { cost: 250, count: 25 }
  const logs = [{ cost: 10 }, { cost: 5.5 }]
  assert.equal(tripLogTotal(logs, archived), 265.5)
  assert.equal(tripLogCount(logs, archived), 27)
  assert.equal(tripLogTotal(logs, { cost: 0, count: 0 }), 15.5)
})
