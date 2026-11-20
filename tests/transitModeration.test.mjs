import assert from 'node:assert/strict'
import test from 'node:test'
import { moderateTransitRoute } from '../server/_transitModeration.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

const base = 'https://firestore.invalid/documents'
const options = {
  base, path: 'projects/test/databases/(default)/documents', headers: {},
  routeId: 'route', status: 'verified', staff: { email: 'staff@example.test' }
}
const doc = fields => Response.json({ fields: toFsDoc(fields), updateTime: 'version-1' })

test('verifying a route commits the status, points, inbox and audit together', async t => {
  let writes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === base + '/transitRoutes/route') return doc({ status: 'unconfirmed', createdBy: 'rider' })
    if (url === base + '/settings/app') return doc({ communityPointsRules: { transitApprove: 12 } })
    assert.equal(url, base + ':commit')
    writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  assert.deepEqual(await moderateTransitRoute(options), { status: 200, rewardedPts: 12 })
  assert.equal(writes.length, 4)
  assert.deepEqual(writes[0].currentDocument, { updateTime: 'version-1' })
  assert.match(writes[1].update.name, /auditLog/)
  assert.deepEqual(writes[2].updateTransforms, [{ fieldPath: 'points', increment: { integerValue: '12' } }])
  assert.deepEqual(writes[3].updateTransforms, [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }])
})

test('retrying a previously rewarded moderation never increments points again', async t => {
  const read = t.mock.method(globalThis, 'fetch', async () => doc({ status: 'verified', createdBy: 'rider', pointsAwarded: true }))
  assert.deepEqual(await moderateTransitRoute(options), { status: 200, rewardedPts: 0 })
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
