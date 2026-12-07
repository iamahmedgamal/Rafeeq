import test from 'node:test'
import assert from 'node:assert/strict'
import { jobDisabledFromDoc, jobExplicitlyDisabled } from '../api/automation.js'

// The endpoint refuses a manual run only on an explicit enabled:false. Everything else means run: a document nobody
// wrote, a jobs map that is missing, a row that is missing, or a value we cannot read. A scheduled job that silently
// stops doing its work because a document was never written is the failure this rule exists to prevent.

test('an explicit false stops the job', () => {
  assert.equal(jobExplicitlyDisabled({ data_watchdog: { enabled: false } }, 'data_watchdog'), true)
})

test('an explicit true, a missing flag and a missing row all run', () => {
  assert.equal(jobExplicitlyDisabled({ data_watchdog: { enabled: true } }, 'data_watchdog'), false)
  assert.equal(jobExplicitlyDisabled({ data_watchdog: {} }, 'data_watchdog'), false)
  assert.equal(jobExplicitlyDisabled({}, 'data_watchdog'), false)
  assert.equal(jobExplicitlyDisabled({ school_sync: { enabled: false } }, 'data_watchdog'), false)
})

test('a shapeless document or row never counts as a refusal', () => {
  for (const jobs of [null, undefined, 'off', [], 0, { data_watchdog: 'off' }, { data_watchdog: [] }, { data_watchdog: { enabled: 'false' } }, { data_watchdog: { enabled: 0 } }]) {
    assert.equal(jobExplicitlyDisabled(jobs, 'data_watchdog'), false, JSON.stringify(jobs))
  }
})

test('the document is read through its jobs map, and a document without one runs', () => {
  assert.equal(jobDisabledFromDoc({ jobs: { data_watchdog: { enabled: false } } }, 'data_watchdog'), true)
  assert.equal(jobDisabledFromDoc({}, 'data_watchdog'), false)
  assert.equal(jobDisabledFromDoc(null, 'data_watchdog'), false)
  assert.equal(jobDisabledFromDoc({ jobs: { data_watchdog: { enabled: false } } }, 'school_sync'), false)
})
