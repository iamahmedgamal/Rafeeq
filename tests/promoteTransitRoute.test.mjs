import assert from 'node:assert/strict'
import test from 'node:test'
import { promoteTransitRoute } from '../server/_transitModeration.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'
import { transitReviewBinding } from '../src/utils/transitReviewBinding.js'
import { lineNumberKey, promoteBlockedReason, sameLineIdentity, endpointHash, routeEndpoints } from '../src/utils/transitModeration.js'
import { PUBLIC_BUSES } from '../src/data/transit.js'

const base = 'https://firestore.invalid/documents'
const path = 'projects/test/databases/(default)/documents'
const staff = { email: 'staff@example.test' }
const doc = fields => Response.json({ fields: toFsDoc(fields), updateTime: 'version-1' })
const notFound = () => Response.json({ error: { status: 'NOT_FOUND' } }, { status: 404 })

// A real bundled line, read from the data the app ships with. Promoting the same line again must be
// refused and the refusal must name this row. Its endpoints are taken through the same helper the
// server uses, so the test proves the generated index agrees with the data it was built from.
const bundledRow = PUBLIC_BUSES.find(row => lineNumberKey(row.no) && endpointHash(row))
const bundledEnds = routeEndpoints(bundledRow)

const riderRoute = (over = {}) => ({
  status: 'verified',
  name: 'خط 59',
  lineNo: '59',
  origin: 'المعادي',
  destination: 'التحرير',
  stops: ['المعادي', 'السيدة زينب', 'التحرير'],
  createdBy: 'rider',
  pointsAwarded: true,
  rewardedPts: 10,
  version: 1,
  ...over
})

const bundledRiderRoute = over => riderRoute({
  lineNo: String(bundledRow.no),
  name: `خط ${bundledRow.no}`,
  origin: bundledEnds.from,
  destination: bundledEnds.to,
  stops: [],
  ...over
})

// Wires a fake Firestore: one route, no promoted row yet, an empty transitData unless given,
// and a commit that records what would be written.
function fakeFirestore(t, { route = riderRoute(), transitData = [], rowExists = false } = {}) {
  const state = { writes: [], runQueries: 0 }
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === `${base}/transitRoutes/route59`) return doc(route)
    if (url === `${base}/transitData/promo_route59`) return rowExists ? doc({ no: route.lineNo, route: 'المعادي – التحرير' }) : notFound()
    if (url === `${base}:runQuery`) {
      state.runQueries++
      return Response.json(transitData.map(row => ({ document: { name: `projects/test/databases/(default)/documents/transitData/${row.id}`, fields: toFsDoc(row) } })))
    }
    assert.equal(url, `${base}:commit`)
    state.writes = JSON.parse(request.body).writes
    return Response.json({})
  })
  return state
}

const call = (over = {}) => promoteTransitRoute({
  base, path, headers: {}, routeId: 'route59', staff,
  expected: transitReviewBinding(over.route || riderRoute()),
  now: '2026-12-06T01:00:00.000Z',
  ...over
})

const tally = { promoted: 0, duplicateRefused: 0, bundleDuplicateRefused: 0, notVerifiedRefused: 0, alreadyPromotedRefused: 0, otherRefused: 0 }

test('a verified route is copied into transitData with its provenance and nothing else', async t => {
  const state = fakeFirestore(t)
  assert.deepEqual(await call(), { status: 200, rowId: 'promo_route59', promoted: true })
  tally.promoted++

  assert.equal(state.writes.length, 2)
  const row = state.writes[0].update
  assert.match(row.name, /transitData\/promo_route59$/)
  assert.deepEqual(state.writes[0].currentDocument, { exists: false })

  const fields = row.fields
  assert.equal(fields.type.stringValue, 'bus')
  assert.equal(fields.no.stringValue, '59')
  assert.equal(fields.route.stringValue, 'المعادي – السيدة زينب – التحرير')
  assert.equal(fields.from.stringValue, 'المعادي')
  assert.equal(fields.to.stringValue, 'التحرير')
  assert.equal(fields.unconfirmed.booleanValue, true)
  assert.equal(fields.fare, undefined, 'an unreviewed fare must not reach riders')
  const promoted = fields.promotedFrom.mapValue.fields
  assert.equal(promoted.collection.stringValue, 'transitRoutes')
  assert.equal(promoted.id.stringValue, 'route59')
  assert.equal(promoted.status.stringValue, 'verified')
  assert.equal(promoted.by.stringValue, staff.email)
  assert.equal(promoted.at.stringValue, '2026-12-06T01:00:00.000Z')

  assert.match(state.writes[1].update.name, /auditLog/)
  assert.equal(state.writes[1].update.fields.action.stringValue, 'transit_promote')

  // Points already awarded stay awarded: promotion writes neither the route, the profile nor a message.
  const names = state.writes.map(write => write.update.name)
  assert.equal(names.some(name => /transitRoutes/.test(name)), false)
  assert.equal(names.some(name => /communityProfiles|messages/.test(name)), false)
})

test('a community-confirmed route carries its staff-reviewed fare, and only a reviewed one', async t => {
  const reviewed = riderRoute({
    status: 'community_confirmed',
    fare: '10 ج',
    fareReview: { fare: '10 ج', evidence: 'تعريفة مارس 2026 المنشورة', verifiedAt: '2026-12-05T10:00:00.000Z', by: 'staff@example.test' }
  })
  const state = fakeFirestore(t, { route: reviewed })
  assert.equal((await call({ route: reviewed })).status, 200)
  tally.promoted++
  const fields = state.writes[0].update.fields
  assert.equal(fields.fare.stringValue, '10 ج')
  assert.equal(fields.fareReview.mapValue.fields.evidence.stringValue, 'تعريفة مارس 2026 المنشورة')

  // The same fare text without a review never reaches the row.
  const unreviewed = riderRoute({ status: 'community_confirmed', fare: '10 ج' })
  const second = fakeFirestore(t, { route: unreviewed })
  assert.equal((await call({ route: unreviewed })).status, 200)
  tally.promoted++
  assert.equal(second.writes[0].update.fields.fare, undefined)
})

test('a route that is not verified is refused with the reason and writes nothing', async t => {
  for (const status of ['unconfirmed', 'needs_review', 'stale', 'rejected']) {
    const route = riderRoute({ status })
    const state = fakeFirestore(t, { route })
    const result = await call({ route })
    assert.equal(result.status, 409)
    assert.equal(result.code, 'not_verified')
    assert.equal(result.error, promoteBlockedReason(status))
    assert.equal(state.writes.length, 0)
    tally.notVerifiedRefused++
  }
})

test('an existing line with the same number and the same endpoints is refused, not duplicated', async t => {
  const state = fakeFirestore(t, {
    transitData: [{ id: 'cta_59', no: 'هيئة النقل العام 59', route: 'المعادي – السيدة زينب – التحرير' }]
  })
  const result = await call()
  assert.equal(result.status, 409)
  assert.equal(result.code, 'duplicate_line')
  assert.equal(result.existing, 'cta_59')
  assert.match(result.error, /cta_59/)
  assert.equal(state.writes.length, 0)
  tally.duplicateRefused++
})

test('the same number with different endpoints is a different service and is allowed through', async t => {
  const state = fakeFirestore(t, {
    transitData: [{ id: 'cta_59_other', no: 'هيئة النقل العام 59', route: 'المعادي – حلوان' }]
  })
  assert.equal((await call()).status, 200)
  tally.promoted++
  assert.equal(state.writes.length, 2)
})

test('promoting the same route twice is refused instead of creating a second row', async t => {
  const state = fakeFirestore(t, { rowExists: true })
  const result = await call()
  assert.equal(result.status, 409)
  assert.equal(result.code, 'already_promoted')
  assert.equal(result.existing, 'promo_route59')
  assert.equal(state.writes.length, 0)
  tally.alreadyPromotedRefused++
})

test('a route edited since it was listed is refused, not promoted from stale data', async t => {
  const state = fakeFirestore(t)
  const result = await call({ expected: transitReviewBinding(riderRoute({ status: 'unconfirmed' })) })
  assert.equal(result.status, 409)
  assert.match(result.error, /اتغيروا/)
  assert.equal(state.writes.length, 0)
  tally.otherRefused++
})

test('a route with no number or no corridor is refused rather than promoted half-empty', async t => {
  for (const route of [riderRoute({ lineNo: '', name: '' }), riderRoute({ stops: [], origin: '', destination: '' })]) {
    const state = fakeFirestore(t, { route })
    const result = await call({ route })
    assert.equal(result.status, 409)
    assert.equal(state.writes.length, 0)
    tally.otherRefused++
  }
})

test('a promoted line that matches a bundled line is refused, and the refusal names the bundled row', async t => {
  const route = bundledRiderRoute()
  const state = fakeFirestore(t, { route })
  const result = await call({ route })
  assert.equal(result.status, 409)
  assert.equal(result.code, 'duplicate_line')
  assert.equal(result.existing, bundledRow.id)
  assert.equal(result.existingSource, 'bundle')
  assert.match(result.error, new RegExp(bundledRow.id))
  assert.equal(state.writes.length, 0)
  tally.bundleDuplicateRefused++
})

test('a different number over a bundled corridor is still a different service and is allowed', async t => {
  // The same two endpoints as the bundled line above, under a number no bundled line carries.
  const route = bundledRiderRoute({ lineNo: '0000', name: 'خط 0000' })
  const state = fakeFirestore(t, { route })
  const result = await call({ route })
  assert.equal(result.status, 200)
  assert.equal(result.promoted, true)
  assert.equal(state.writes.length, 2)
  tally.promoted++
})

test('line identity is the number plus the two endpoints, compared after spelling noise', () => {
  assert.equal(lineNumberKey('هيئة النقل العام 59'), '59')
  assert.equal(lineNumberKey('٥٩'), '59')
  assert.equal(lineNumberKey('8ط'), '8ط')
  assert.notEqual(lineNumberKey('8ط'), lineNumberKey('8'))
  assert.equal(sameLineIdentity(
    { no: 'هيئة النقل العام 59', route: 'المعادى – السيده زينب – التحرير' },
    { no: '59', stops: ['المعادي', 'التحرير'] }
  ), true)
  assert.equal(sameLineIdentity(
    { no: '59', route: 'المعادي – حلوان' },
    { no: '59', route: 'المعادي – التحرير' }
  ), false)
  assert.equal(sameLineIdentity({ no: '59', route: 'المعادي – التحرير' }, { no: '', route: 'المعادي – التحرير' }), false)
})

test('counts', () => {
  console.log(`promoted=${tally.promoted} duplicate_refused=${tally.duplicateRefused} bundle_duplicate_refused=${tally.bundleDuplicateRefused} not_verified_refused=${tally.notVerifiedRefused} already_promoted_refused=${tally.alreadyPromotedRefused} other_refused=${tally.otherRefused}`)
  assert.deepEqual(tally, { promoted: 5, duplicateRefused: 1, bundleDuplicateRefused: 1, notVerifiedRefused: 4, alreadyPromotedRefused: 1, otherRefused: 3 })
})
