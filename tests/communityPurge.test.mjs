import test from 'node:test'
import assert from 'node:assert/strict'
import { purgePostBlockers, purgeProfileBlockers, purgePlan } from '../server/_communityPurge.js'

test('a deleted post can be purged, a live one cannot', () => {
  assert.deepEqual(purgePostBlockers({ status: 'deleted' }), [])
  assert.deepEqual(purgePostBlockers({ status: 'deleted_by_user' }), [])
  assert.deepEqual(purgePostBlockers({ deletedByUser: true }), [])
  assert.equal(purgePostBlockers({ status: 'active' }).length, 1)
  assert.equal(purgePostBlockers({}).length, 1)
})

test('a pinned or reported post is held back even when deleted', () => {
  assert.equal(purgePostBlockers({ status: 'deleted', pinned: true }).length, 1)
  assert.equal(purgePostBlockers({ status: 'deleted', reportCount: 2 }).length, 1)
  assert.deepEqual(purgePostBlockers({ status: 'deleted', reportCount: 0, pinned: false }), [])
})

test('an empty profile shell can be purged and anything with identity is refused', () => {
  assert.deepEqual(purgeProfileBlockers({}), [])
  assert.deepEqual(purgeProfileBlockers({ points: 0, avatarId: 'av_1' }), [])
  assert.equal(purgeProfileBlockers({ displayName: 'أحمد' }).length, 1)
  assert.equal(purgeProfileBlockers({ username: 'ahmed' }).length, 1)
  assert.equal(purgeProfileBlockers({ points: 23 }).length, 1)
  assert.equal(purgeProfileBlockers({ postsCount: 3 }).length, 1)
  assert.equal(purgeProfileBlockers({ avatarId: 'https://example.test/a.png' }).length, 1)
  assert.equal(purgeProfileBlockers({}, { authoredPosts: 1 }).length, 1)
})

test('the plan a dry run shows and the delete it precedes are the same object', () => {
  const plan = purgePlan({ kind: 'post', before: { status: 'deleted_by_user', uid: 'u1', title: 'x', points: 0 }, counts: { posts: 12, profiles: 4 } })
  assert.deepEqual(plan.blockers, [])
  assert.equal(plan.before.status, 'deleted_by_user')
  assert.equal(plan.before.deletedByUser, false)
  assert.equal(plan.before.uid, 'u1')
  assert.deepEqual(plan.counts, { posts: 12, profiles: 4 })
})

test('a live post plans nothing and says why', () => {
  const plan = purgePlan({ kind: 'post', before: { status: 'active' } })
  assert.equal(plan.blockers.length, 1)
  assert.equal(plan.before.status, 'active')
})

test('a profile plan uses the authored-post count it was given', () => {
  assert.deepEqual(purgePlan({ kind: 'profile', before: { points: 0 }, authoredPosts: 0 }).blockers, [])
  assert.equal(purgePlan({ kind: 'profile', before: { points: 0 }, authoredPosts: 2 }).blockers.length, 1)
})
