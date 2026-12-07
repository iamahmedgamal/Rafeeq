import test from 'node:test'
import assert from 'node:assert/strict'
import { purgeAuthorCounterPatch } from '../server/_communityPurge.js'

const legacy = (over = {}) => ({ postsCount: 0, likesReceived: 0, badges: [], manualBadges: [], ...over })

// A row purged before the withdrawal existed: the correction comes from what still exists, never from the deleted row.
test('a legacy row is corrected from what still exists, counter and likes together', () => {
  const patch = purgeAuthorCounterPatch({ profile: legacy({ postsCount: 3, likesReceived: 40, badges: ['first_post', 'liked_10'] }), remainingPosts: 2, remainingLikes: 8 })
  assert.deepEqual(patch.fields, { postsCount: 2, likesReceived: 8, badges: ['first_post'] })
  assert.equal(patch.audit.likesUnverified, false)
})

test('a likes recount that could not be read leaves the number alone and says so', () => {
  const patch = purgeAuthorCounterPatch({ profile: legacy({ postsCount: 2, likesReceived: 40, badges: ['liked_10'] }), remainingPosts: 1, remainingLikes: null })
  assert.deepEqual(patch.fields, { postsCount: 1, badges: ['first_post', 'liked_10'] })
  assert.equal('likesReceived' in patch.fields, false)
  assert.equal(patch.audit.likesUnverified, true)
})

test('a caller that does not correct likes gets nothing back when nothing else changed', () => {
  assert.equal(purgeAuthorCounterPatch({ profile: legacy({ postsCount: 2, likesReceived: 5 }), remainingPosts: 2 }), null)
})

test('an unverified likes recount is recorded even when no counter moves', () => {
  const patch = purgeAuthorCounterPatch({ profile: legacy({ postsCount: 2, likesReceived: 5 }), remainingPosts: 2, remainingLikes: null })
  assert.deepEqual(patch.fields, {})
  assert.equal(patch.audit.likesUnverified, true)
})

test('a manual badge survives the correction and an earned one does not', () => {
  const patch = purgeAuthorCounterPatch({ profile: legacy({ postsCount: 1, likesReceived: 12, manualBadges: ['organized'], badges: ['first_post', 'liked_10', 'organized'] }), remainingPosts: 0, remainingLikes: 0 })
  assert.deepEqual(patch.fields.badges, ['organized'])
})
