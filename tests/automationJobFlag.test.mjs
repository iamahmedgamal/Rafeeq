import test from 'node:test'
import assert from 'node:assert/strict'
import handler, { jobDisabledFromDoc, jobDisabledBySettings, jobExplicitlyDisabled } from '../api/automation.js'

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

// The flag is the switch for the scheduled run too. A cron request carries no staff token, so these three cases go
// through the same handler the scheduler calls, with the settings read injected: the flag off stops the run, the flag
// on lets it through, and a settings document we cannot read lets it through as well.
const cronRequest = () => ({ method: 'POST', headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }, body: { action: 'run_job', jobId: 'data_watchdog' } })
const fakeRes = () => { const r = { code: 0, body: null, headers: {} }; r.status = code => { r.code = code; return r }; r.json = body => { r.body = body; return r }; r.setHeader = (k, v) => { r.headers[k] = v; return r }; r.end = () => r; return r }

test('a switch that reads stopped stops the scheduled run too', async () => {
  process.env.CRON_SECRET = 'test-cron-secret-0123456789abcdefg'
  const res = fakeRes()
  await handler(cronRequest(), res, { jobDisabledBySettings: async () => true })
  assert.equal(res.code, 409)
  assert.equal(res.body.error, 'job_disabled')
})

test('an enabled switch lets the scheduled run through', async () => {
  process.env.CRON_SECRET = 'test-cron-secret-0123456789abcdefg'
  const res = fakeRes()
  await handler(cronRequest(), res, { jobDisabledBySettings: async () => false })
  assert.equal(res.code, 200)
  assert.equal(res.body.report.jobId, 'data_watchdog')
})

test('a settings document we cannot read lets the scheduled run through', async () => {
  process.env.CRON_SECRET = 'test-cron-secret-0123456789abcdefg'
  const res = fakeRes()
  const unreadable = jobId => jobDisabledBySettings(jobId, { project_id: 'test', client_email: 'test@example.test', private_key: 'not-a-real-key' })
  await handler(cronRequest(), res, { jobDisabledBySettings: unreadable })
  assert.equal(res.code, 200)
  assert.equal(res.body.report.jobId, 'data_watchdog')
})
