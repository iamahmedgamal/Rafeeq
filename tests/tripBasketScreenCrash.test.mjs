// «مشاويري» crashed as soon as one errand was in the basket: App.jsx built the screen's rows as {t,s,v} and
// handed them to missingTripDocs, which reads {service, variant} (utils/tripPapers.js:33 -> service.docs). The
// error boundary replaced the whole section, so the clear control that lives in that header could never be reached
// with rows present. Found 09/12/2026 while adding the clear control.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tripRows, missingTripDocs } from '../src/utils/tripPapers.js'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const passport = { id: 'passport', name: 'جواز سفر', docs: ['صورة البطاقة'] }
const byId = id => (id === 'passport' ? passport : undefined)
const varsOf = () => []
const trips = [{ k: 'passport.x', svc: 'passport', name: 'جواز سفر', v: null, fee: 0, feePicked: false }]

test('the trips screen hands missingTripDocs the rows it can read', () => {
  assert.ok(app.includes('missingTripDocs(tripRows('), 'App.jsx passes the mapped {t,s,v} rows again; missingTripDocs reads {service, variant}')
  const missing = missingTripDocs(tripRows(trips, byId, varsOf), {}).missing
  assert.deepEqual(missing, { 'صورة البطاقة': [passport] })
})

test('the shape that crashed it is the one tripDocs cannot read', () => {
  const mapped = tripRows(trips, byId, varsOf).map(({ trip, service, variant }) => ({ t: trip, s: service, v: variant }))
  assert.throws(() => missingTripDocs(mapped, {}), /docs/, 'the mapped rows no longer crash, so this guard is stale')
})
