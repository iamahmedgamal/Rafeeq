import {transitReviewBinding} from '../src/utils/transitReviewBinding.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { moderateTransitRoute } from '../server/_transitModeration.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

const base = 'https://firestore.invalid/documents'
const options = {
  base, path: 'projects/test/databases/(default)/documents', headers: {},
  routeId: 'route', status: 'verified', expected:transitReviewBinding({status:'unconfirmed'}), staff: { email: 'staff@example.test' }
}
const doc = fields => Response.json({ fields: toFsDoc(fields), updateTime: 'version-1' })

test('verifying a route commits the status, points, inbox and audit together', async t => {
  let writes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (/\/communityProfiles\//.test(url)) return doc({ uid: 'rider', points: 0 })
    if (url === base + '/transitRoutes/route') return doc({ status: 'unconfirmed', createdBy: 'rider' })
    if (url === base + '/settings/app') return doc({ communityPointsRules: { transitApprove: 12 } })
    assert.equal(url, base + ':commit')
    writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  assert.deepEqual(await moderateTransitRoute(options), { status: 200, rewardedPts: 12 })
  // The award moves the ledger row, the balance, the month row and the profile in the same commit as the status,
  // the audit line and the inbox message: the same three documents a suggestion award moves.
  assert.equal(writes.length, 7)
  assert.deepEqual(writes[0].currentDocument, { updateTime: 'version-1' })
  assert.match(writes[1].update.name, /auditLog/)
  const ledger = writes.find(w => /pointsLedger/.test(w.update?.name || ''))
  assert.ok(ledger, 'a ledger row is written')
  assert.deepEqual(ledger.currentDocument, { exists: false }, 'a retried award cannot write the row twice')
  const balance = writes.find(w => /pointsBalances/.test(w.update?.name || ''))
  assert.deepEqual(balance.updateTransforms, [{ fieldPath: 'balance', increment: { integerValue: '12' } }, { fieldPath: 'reputationXp', increment: { integerValue: '12' } }])
  const month = writes.find(w => /pointsMonths/.test(w.update?.name || ''))
  assert.deepEqual(month.updateTransforms, [{ fieldPath: 'reputationXp', increment: { integerValue: '12' } }])
  const profile = writes.find(w => /communityProfiles/.test(w.update?.name || ''))
  assert.deepEqual(profile.updateTransforms, [{ fieldPath: 'points', increment: { integerValue: '12' } }])
  const message = writes.find(w => /messages/.test(w.update?.name || ''))
  assert.deepEqual(message.updateTransforms, [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }])
})

test('retrying a previously rewarded moderation never increments points again', async t => {
  const read = t.mock.method(globalThis, 'fetch', async () => doc({ status: 'verified', createdBy: 'rider', pointsAwarded: true }))
  assert.deepEqual(await moderateTransitRoute({...options,expected:transitReviewBinding({status:'verified'})}), { status: 200, rewardedPts: 0 })
  assert.equal(read.mock.callCount(), 1)
})

test('a rejected commit never reports a reward and surfaces a concurrent update', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === base + '/transitRoutes/route') return doc({ status: 'unconfirmed', createdBy: 'rider' })
    if (url === base + '/settings/app') return doc({})
    assert.equal(url, base + ':commit')
    return Response.json({ error: { status: 'FAILED_PRECONDITION' } }, { status: 400 })
  })
  const result = await moderateTransitRoute(options)
  assert.equal(result.status, 409)
  assert.equal(result.rewardedPts, undefined)
})

import { reviewTransitFare } from '../server/_transitModeration.js'
import { fareReviewed } from '../src/utils/transitModeration.js'

test('fare review needs evidence, stores the reviewed fare text with a date, and is audited', async t => {
  let writes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (/\/communityProfiles\//.test(url)) return doc({ uid: 'rider', points: 0 })
    if (url === base + '/transitRoutes/route') return doc({ status: 'unconfirmed', fare: '10 ج' })
    writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  const o = { base, path: options.path, headers: {}, routeId: 'route', staff: options.staff,expected:transitReviewBinding({status:'unconfirmed',fare:'10 ج'}) }
  assert.equal((await reviewTransitFare({ ...o, evidence: 'قصير' })).status, 400)
  assert.deepEqual(await reviewTransitFare({ ...o, evidence: 'ركوب فعلي 2026-11-22 من الموقف' }), { status: 200 })
  const fields = writes[0].update.fields.fareReview.mapValue.fields
  assert.equal(fields.fare.stringValue, '10 ج')
  assert.ok(fields.verifiedAt.stringValue && fields.evidence.stringValue)
  assert.equal(writes[1].update.fields.action.stringValue, 'transit_fare_review')
})

test('route status alone never makes a fare displayable, and an edited fare drops its review', () => {
  assert.equal(fareReviewed({ status: 'verified', fare: '10 ج' }), false)
  const rv = { fare: '10 ج', evidence: 'مصدر', verifiedAt: '2026-11-22T10:00:00Z' }
  assert.equal(fareReviewed({ fare: '10 ج', fareReview: rv }), true)
  assert.equal(fareReviewed({ fare: '12 ج', fareReview: rv }), false)
})

test('stale displayed fare or missing binding cannot review a newer fare, no commit',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>doc({status:'unconfirmed',fare:'12 ج'}))
 for(const expected of [undefined,transitReviewBinding({status:'unconfirmed',fare:'10 ج'})]){
  const result=await reviewTransitFare({...options,expected,evidence:'LOCAL source evidence'})
  assert.equal(result.status,409)
 }
 assert.equal(mock.mock.callCount(),2)
})
