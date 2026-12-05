import assert from 'node:assert/strict'
import test from 'node:test'
import {transitReviewBinding} from '../src/utils/transitReviewBinding.js'
import { applyTransitReport, dismissTransitReport, moderateTransitRoute } from '../server/_transitModeration.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'
import { canApplyReport, fareEvidenceValid, proposalValue } from '../src/utils/transitModeration.js'

const base = 'https://firestore.invalid/documents'
const path = 'projects/test/databases/(default)/documents'
const headers = {}
const staff = { email: 'staff@example.test' }
const reportId = 'rep_route_v1_rider'
const doc = fields => Response.json({ fields: toFsDoc(fields), updateTime: 'version-1' })
const route = { name: 'خط', origin: 'القاهرة', destination: 'الجيزة', stops: ['أ', 'ب'], fare: '10 ج', status: 'needs_review' }
const binding = transitReviewBinding(route)
const evidence = 'تعريفة معلنة 2026-12-05 من موقف الجيزة'

test('applying a reviewed fare report writes the fare, its review and the closed report in one commit', async t => {
  let writes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === `${base}/transitReports/${reportId}`) return doc({ routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'open' })
    if (url === `${base}/transitRoutes/route`) return doc(route)
    assert.equal(url, `${base}:commit`)
    writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  assert.deepEqual(await applyTransitReport({ base, path, headers, routeId: 'route', reportId, evidence, staff, expected: binding }), { status: 200, field: 'fare', value: '12 ج' })
  assert.equal(writes.length, 3)
  assert.deepEqual(writes[0].currentDocument, { updateTime: 'version-1' })
  assert.equal(writes[0].update.fields.fare.stringValue, '12 ج')
  assert.equal(writes[0].update.fields.version.integerValue, '2')
  const review = writes[0].update.fields.fareReview.mapValue.fields
  assert.equal(review.fare.stringValue, '12 ج')
  assert.equal(review.evidence.stringValue, evidence)
  assert.ok(review.verifiedAt.stringValue && review.by.stringValue)
  assert.equal(writes[1].update.fields.status.stringValue, 'applied')
  assert.equal(writes[1].update.fields.resolution.mapValue.fields.value.stringValue, '12 ج')
  assert.deepEqual(writes[1].currentDocument, { updateTime: 'version-1' })
  assert.equal(writes[2].update.fields.action.stringValue, 'transit_report_apply')
})

test('a fare correction never commits without a review source', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async url => {
    if (url === `${base}/transitReports/${reportId}`) return doc({ routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'open' })
    return doc(route)
  })
  assert.equal((await applyTransitReport({ base, path, headers, routeId: 'route', reportId, evidence: 'قصير', staff, expected: binding })).status, 400)
  assert.equal(mock.mock.callCount(), 1)
})

test('a stale route binding blocks the report decision before any write', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async url => {
    if (url === `${base}/transitReports/${reportId}`) return doc({ routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'open' })
    return doc({ ...route, fare: '15 ج' })
  })
  const result = await applyTransitReport({ base, path, headers, routeId: 'route', reportId, evidence, staff, expected: binding })
  assert.equal(result.status, 409)
  assert.equal(mock.mock.callCount(), 2)
})

const refuseReport = async (t, fields) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => doc(fields))
  const result = await applyTransitReport({ base, path, headers, routeId: 'route', reportId, evidence, staff, expected: binding })
  assert.equal(result.status, 409)
  assert.equal(mock.mock.callCount(), 1)
}

test('a report that is already closed cannot be applied twice', t => refuseReport(t, { routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'applied' }))

test('a report never applies to a different route', t => refuseReport(t, { routeId: 'other', reason: 'fare_change', proposed: '12 ج', status: 'open' }))

test('a reason that carries no route correction is never applied', t => refuseReport(t, { routeId: 'route', reason: 'inaccurate', proposed: 'المسار غلط', status: 'open' }))

test('a stops report writes the proposed stops list to the route', async t => {
  let writes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === `${base}/transitReports/${reportId}`) return doc({ routeId: 'route', reason: 'stops_changed', proposed: 'أ, ج, د', status: 'open' })
    if (url === `${base}/transitRoutes/route`) return doc(route)
    writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  const result = await applyTransitReport({ base, path, headers, routeId: 'route', reportId, evidence: '', staff, expected: binding })
  assert.deepEqual(result, { status: 200, field: 'stops', value: ['أ', 'ج', 'د'] })
  assert.deepEqual(writes[0].update.fields.stops.arrayValue.values.map(v => v.stringValue), ['أ', 'ج', 'د'])
  assert.equal(writes[0].update.fields.fareReview, undefined)
  assert.equal(writes[0].update.fields.version, undefined)
})

test('dismissing a report closes it and never writes the route', async t => {
  let writes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === `${base}/transitReports/${reportId}`) return doc({ routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'open' })
    assert.equal(url, `${base}:commit`)
    writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  assert.deepEqual(await dismissTransitReport({ base, path, headers, reportId, note: 'المصدر الرسمي لسه بيقول 10', staff }), { status: 200 })
  assert.equal(writes.length, 2)
  assert.equal(writes[0].update.name.endsWith(`/transitReports/${reportId}`), true)
  assert.equal(writes[0].update.fields.status.stringValue, 'dismissed')
  assert.equal(writes[1].update.fields.action.stringValue, 'transit_report_dismiss')
})

test('a conflicting commit on either decision reports a concurrent update', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === `${base}/transitReports/${reportId}`) return doc({ routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'open' })
    if (url === `${base}/transitRoutes/route`) return doc(route)
    return Response.json({ error: { status: 'FAILED_PRECONDITION' } }, { status: 400 })
  })
  assert.equal((await applyTransitReport({ base, path, headers, routeId: 'route', reportId, evidence, staff, expected: binding })).status, 409)
  assert.equal((await dismissTransitReport({ base, path, headers, reportId, staff })).status, 409)
})

test('proposals are normalized to the field they would change', () => {
  assert.equal(proposalValue('fare_change', ' 12   ج '), '12 ج')
  assert.equal(proposalValue('fare_change', 'مش متأكد'), null)
  assert.deepEqual(proposalValue('stops_changed', ' أ ، ج,د '), ['أ', 'ج', 'د'])
  assert.equal(proposalValue('stops_changed', ' , '), null)
  assert.equal(proposalValue('inaccurate', 'أي حاجة'), null)
  assert.equal(proposalValue('fare_change', ''), null)
})

test('only a reviewed, useful report against the loaded route can be applied', () => {
  const loaded = { fare: '10 ج', stops: ['أ', 'ب'] }
  assert.deepEqual(canApplyReport({ reason: 'fare_change', proposed: '12 ج', status: 'open' }, loaded), { ok: true, field: 'fare', value: '12 ج' })
  assert.equal(canApplyReport({ reason: 'fare_change', proposed: '10 ج', status: 'open' }, loaded).ok, false)
  assert.equal(canApplyReport({ reason: 'stops_changed', proposed: 'أ, ب', status: 'open' }, loaded).ok, false)
  assert.equal(canApplyReport({ reason: 'fare_change', proposed: '12 ج', status: 'dismissed' }, loaded).ok, false)
  assert.equal(canApplyReport({ reason: 'cancelled', proposed: 'الخط اتلغى', status: 'open' }, loaded).ok, false)
  assert.equal(canApplyReport({ reason: 'fare_change', proposed: '12 ج', status: 'open' }, null).ok, false)
  assert.equal(canApplyReport(null, loaded).ok, false)
})

test('a fare review source has to be specific enough to be worth recording', () => {
  assert.equal(fareEvidenceValid('ركوب فعلي 2026-12-05'), true)
  assert.equal(fareEvidenceValid('  قصير  '), false)
  assert.equal(fareEvidenceValid(''), false)
  assert.equal(fareEvidenceValid('ا'.repeat(301)), false)
})

test('a fare correction keeps old-version votes and reports resolvable and the reward path intact', async t => {
  const bumped = { ...route, version: 2, status: 'unconfirmed', createdBy: 'rider' }
  const commits = []
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === `${base}/transitReports/rep_route_v2_rider`) return doc({ routeId: 'route', reason: 'fare_change', proposed: '12 ج', status: 'open', version: 2 })
    if (url === `${base}/transitRoutes/route`) return doc(bumped)
    if (url === `${base}/settings/app`) return doc({ communityPointsRules: { transitApprove: 12 } })
    commits.push(JSON.parse(request.body).writes[0].update.fields)
    return Response.json({})
  })
  const applied = await applyTransitReport({ base, path, headers, routeId: 'route', reportId: 'rep_route_v2_rider', evidence, staff, expected: transitReviewBinding(bumped) })
  assert.deepEqual(applied, { status: 200, field: 'fare', value: '12 ج' })
  assert.equal(commits[0].version.integerValue, '3')
  assert.equal(commits[0].status, undefined)

  const result = await moderateTransitRoute({ base, path, headers: {}, routeId: 'route', status: 'verified', expected: transitReviewBinding(bumped), staff })
  assert.deepEqual(result, { status: 200, rewardedPts: 12 })
})
