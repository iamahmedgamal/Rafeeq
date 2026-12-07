import test from 'node:test'
import assert from 'node:assert/strict'
import { jobsKnown, jobsMapFrom, jobsPayload } from '../src/admin/automationJobsStore.js'

// The dashboard kept each job's on/off flag in localStorage only, so two admins on two machines saw two truths and the
// toggle controlled nothing shared. These pin the server document's shape and the rule that an unread state is unknown.

test('a missing or shapeless document is not a stored state', () => {
  assert.equal(jobsMapFrom(null), null)
  assert.equal(jobsMapFrom({}), null)
  assert.equal(jobsMapFrom({ jobs: 'on' }), null)
  assert.equal(jobsMapFrom({ jobs: [] }), null)
})

test('stored rows keep their enabled flag, and a row without one reads as on', () => {
  const map = jobsMapFrom({ jobs: { data_watchdog: { enabled: false, lastStatus: 'warning' }, school_sync: {}, broken: 'x' } })
  assert.deepEqual(map, { data_watchdog: { enabled: false, lastStatus: 'warning' }, school_sync: { enabled: true } })
})

test('an empty jobs map is a real answer, not a missing one', () => {
  assert.deepEqual(jobsMapFrom({ jobs: {} }), {})
})

test('the written payload carries the flags and nothing else', () => {
  assert.deepEqual(jobsPayload({ a: { enabled: false } }), { jobs: { a: { enabled: false } } })
  assert.deepEqual(jobsPayload(null), { jobs: {} })
})

test('only a server answer makes the flags known', () => {
  assert.equal(jobsKnown('ready'), true)
  assert.equal(jobsKnown('empty'), true)
  for (const state of ['loading', 'error', 'offline', 'forbidden', 'timeout', 'quota']) assert.equal(jobsKnown(state), false)
})
