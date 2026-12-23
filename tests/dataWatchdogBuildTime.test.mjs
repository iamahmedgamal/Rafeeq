import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import handler from '../api/automation.js'
import { DATA_AUDIT_REPORT } from '../src/data/dataAuditReport.generated.js'
import { BUILTIN } from '../src/data/services.js'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { detectDuplicatePlaces } from '../src/utils/placesSchema.js'

// The data audit ran inside the request until 2026-12-15: 1,104 places normalised and every place compared with
// every other one, about 2.5 s of CPU against a 10 ms free-plan budget, which is why /api/automation answered 503
// with Cloudflare error 1102. These tests hold the two halves of the fix: the catalogs are not loaded when the
// handler is imported, and a scheduled watchdog answers from the report the build wrote.

const fakeRes = () => {
  const res = { code: 0, body: null, headers: {} }
  res.status = code => { res.code = code; return res }
  res.json = body => { res.body = body; return res }
  res.setHeader = (key, value) => { res.headers[key] = value; return res }
  res.end = () => res
  return res
}

test('the automation handler imports no catalog or audit module at module scope', () => {
  const source = readFileSync('api/automation.js', 'utf8')
  const beforeFunctions = source.slice(0, source.indexOf('export function jobExplicitlyDisabled'))
  assert.doesNotMatch(beforeFunctions, /from '.*data\/(places|services)\.js'/)
  assert.doesNotMatch(beforeFunctions, /from '.*(placesSchema|radar)\.js'/)
  assert.doesNotMatch(beforeFunctions, /from '.*_(sourceHealth|schoolAutomation|communityAutomation)\.js'/)
})

test('a scheduled data_watchdog answers 200 from the build report, with no catalog work in the request', async () => {
  const CRON = 'test-cron-secret-0123456789abcdefg'
  process.env.CRON_SECRET = CRON
  delete process.env.FIREBASE_SERVICE_ACCOUNT
  const res = fakeRes()
  await handler(
    { method: 'POST', headers: { authorization: `Bearer ${CRON}` }, body: { action: 'run_job', jobId: 'data_watchdog' } },
    res,
    { jobDisabledBySettings: async () => false }
  )
  assert.equal(res.code, 200)
  const report = res.body.report
  assert.equal(report.jobId, 'data_watchdog')
  assert.equal(report.source, 'build')
  assert.equal(report.summary.totalPlacesAudited, DATA_AUDIT_REPORT.totals.places)
  assert.equal(report.summary.totalServicesAudited, DATA_AUDIT_REPORT.totals.services)
  assert.equal(report.summary.invalidCoordinatesCount, DATA_AUDIT_REPORT.places.invalidCoordinates.count)
  assert.equal(report.summary.duplicatePlacesCount, DATA_AUDIT_REPORT.places.duplicateCandidates.count)
  assert.ok(report.processedCount > 1000)
  assert.ok(report.durationMs < 50, `a watchdog run reads a report; it took ${report.durationMs} ms`)
})

test('the committed report describes the data in this tree', () => {
  const places = Object.values(PLACES_BY_SERVICE).reduce((total, rows) => total + (rows || []).length, 0)
  assert.equal(DATA_AUDIT_REPORT.totals.places, places, 'src/data/dataAuditReport.generated.js is out of date: run npm run audit:data')
  assert.equal(DATA_AUDIT_REPORT.totals.services, BUILTIN.length, 'src/data/dataAuditReport.generated.js is out of date: run npm run audit:data')
  assert.equal(DATA_AUDIT_REPORT.errors.count, 0, 'the shipped data has an audit error; the build would stop')
  assert.match(DATA_AUDIT_REPORT.dataFingerprint, /^sha256:[0-9a-f]{64}$/)
})

// The index that replaced the double loop is only worth having if it answers exactly what the double loop answered.
test('duplicate rules survive the indexed search', () => {
  const rows = [
    { id: 'a', name: 'مصلحة الأحوال المدنية بالجيزة', category: 'civil', lat: 30.0, lng: 31.17 },
    { id: 'b', name: 'مصلحة الأحوال المدنية بالجيزة', category: 'civil', lat: 30.9, lng: 31.9 },
    { id: 'c', name: 'سجل', category: 'civil', lat: 30.0, lng: 31.17 },
    { id: 'd', name: 'سجل', category: 'civil', lat: 30.9, lng: 31.9 },
    { id: 'e', name: 'مصلحة الأحوال المدنية بالجيزة', category: 'passport', lat: 30.0, lng: 31.17 },
    { id: 'f', name: 'مرور شبرا الخيمة', category: 'traffic', lat: 30.12, lng: 31.24 },
    { id: 'g', name: 'مرور شبين القناطر', category: 'traffic', lat: 30.1205, lng: 31.2405 }
  ]
  const pairs = detectDuplicatePlaces(rows).map(row => `${row.primaryId}>${row.duplicateId}:${row.reason}`)
  assert.deepEqual(pairs, ['a>b:name_match', 'c>d:name_match', 'f>g:proximity'])
})
