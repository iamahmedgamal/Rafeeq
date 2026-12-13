import test from 'node:test'
import assert from 'node:assert/strict'
import { withdrawalPatch } from '../server/_profileCounters.js'

const member = (over = {}) => ({ postsCount: 0, commentsCount: 0, likesReceived: 0, bestAnswersCount: 0, points: 0, manualBadges: [], badges: [], ...over })

// The bug this guards: a badge outlived the post it was earned from, because nothing ever took a counter back down.
test('a member who deletes their only post loses the first-post badge in the same patch', () => {
  const patch = withdrawalPatch({ profile: member({ postsCount: 1, badges: ['first_post'] }), next: { postsCount: 0 } })
  assert.deepEqual(patch.fields, { postsCount: 0, badges: [] })
  assert.deepEqual(patch.audit.before, { postsCount: 1, badges: ['first_post'] })
  assert.deepEqual(patch.audit.after, { postsCount: 0, badges: [] })
})

test('a member with posts left keeps the badge and only the counter moves', () => {
  const patch = withdrawalPatch({ profile: member({ postsCount: 2, badges: ['first_post'] }), next: { postsCount: 1 } })
  assert.deepEqual(patch.fields, { postsCount: 1 })
  assert.equal('badges' in patch.fields, false)
})

test('five comments down to four takes مساعد نشط with it', () => {
  const patch = withdrawalPatch({ profile: member({ commentsCount: 5, badges: ['helper_5'] }), next: { commentsCount: 4 } })
  assert.deepEqual(patch.fields, { commentsCount: 4, badges: [] })
})

test('a manual badge is not lost when a counter drops, and neither is رفيق Pro', () => {
  const manual = withdrawalPatch({ profile: member({ postsCount: 1, manualBadges: ['organized'], badges: ['organized'] }), next: { postsCount: 0 } })
  assert.deepEqual(manual.fields, { postsCount: 0 })
  assert.equal('badges' in manual.fields, false, 'a badge that did not change is not rewritten')
  const pro = withdrawalPatch({ profile: member({ postsCount: 1, isPro: true, badges: ['first_post', 'pro_supporter'] }), next: { postsCount: 0 } })
  assert.deepEqual(pro.fields, { postsCount: 0, badges: ['pro_supporter'] })
})

// The id that started this whole thing: a badge that is neither earned from a counter nor granted by a person cannot
// survive a withdrawal, because the recompute is the only thing that decides what a card prints.
test('a badge with no rule and no grant goes with the counter', () => {
  const ghost = withdrawalPatch({ profile: member({ postsCount: 1, badges: ['first_post', 'active_helper'] }), next: { postsCount: 0 } })
  assert.deepEqual(ghost.fields, { postsCount: 0, badges: [] })
})

test('nothing is written when the recounted total already matches', () => {
  assert.equal(withdrawalPatch({ profile: member({ postsCount: 0, badges: [] }), next: { postsCount: 0 } }), null)
})

test('a count that arrives below zero is floored, not stored', () => {
  const patch = withdrawalPatch({ profile: member({ postsCount: 1, badges: ['first_post'] }), next: { postsCount: -3 } })
  assert.equal(patch.fields.postsCount, 0)
})
