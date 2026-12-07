import test from 'node:test'
import assert from 'node:assert/strict'
import { withdrawalPatch } from '../server/_profileCounters.js'

const member = (over = {}) => ({ postsCount: 0, commentsCount: 0, likesReceived: 0, bestAnswersCount: 0, points: 0, manualBadges: [], badges: [], ...over })

// A vote on content that no longer exists describes nothing, so the likes it carried stop counting when the content goes.
test('deleting a post takes its likes off the author and drops liked_10', () => {
  const patch = withdrawalPatch({ profile: member({ postsCount: 1, likesReceived: 15, badges: ['first_post', 'liked_10'] }), next: { postsCount: 0, likesReceived: 3 } })
  assert.deepEqual(patch.fields, { postsCount: 0, likesReceived: 3, badges: [] })
})

test('likes left above ten keep the badge', () => {
  const patch = withdrawalPatch({ profile: member({ likesReceived: 20, badges: ['liked_10'] }), next: { likesReceived: 15 } })
  assert.deepEqual(patch.fields, { likesReceived: 15 })
  assert.equal('badges' in patch.fields, false)
})

test('likesReceived never goes below zero when the content carried more likes than the profile holds', () => {
  const patch = withdrawalPatch({ profile: member({ likesReceived: 2, badges: ['liked_10'] }), next: { likesReceived: 0 } })
  assert.equal(patch.fields.likesReceived, 0)
})

test('points are never touched by a withdrawal', () => {
  const patch = withdrawalPatch({ profile: member({ postsCount: 1, likesReceived: 12, points: 240, badges: ['liked_10', 'top_expert'] }), next: { postsCount: 0, likesReceived: 0 } })
  assert.equal('points' in patch.fields, false)
  assert.deepEqual(patch.fields.badges, ['top_expert'])
})
