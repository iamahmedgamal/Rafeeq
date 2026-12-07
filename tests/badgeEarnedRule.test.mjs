import test from 'node:test'
import assert from 'node:assert/strict'
import { BADGE_DEFS, EARNED_BADGE_IDS, EARNED_BADGE_PROGRESS, computeEarnedBadges } from '../src/utils/communityProfile.js'

// The card draws its locked row from EARNED_BADGE_IDS and shows progress from EARNED_BADGE_PROGRESS, while the award
// itself comes from computeEarnedBadges. All three have to name the same badges and the same thresholds, or the card
// promises something the server never grants, or hides one it does.
test('the locked row covers exactly the badges the award rule can grant', () => {
  const maxed = { postsCount: 1, commentsCount: 5, bestAnswersCount: 1, likesReceived: 10, points: 200 }
  assert.deepEqual(computeEarnedBadges(maxed).sort(), [...EARNED_BADGE_IDS].sort())
  assert.deepEqual(computeEarnedBadges({}), [])
  for (const id of EARNED_BADGE_IDS) assert.ok(BADGE_DEFS[id], `${id} has a definition`)
})

test('each progress target is the exact threshold the award rule uses', () => {
  for (const id of EARNED_BADGE_IDS) {
    const { stat, target } = EARNED_BADGE_PROGRESS[id]
    assert.ok(stat && target > 0, `${id} states a stat and a target`)
    assert.ok(!computeEarnedBadges({ [stat]: target - 1 }).includes(id), `${id} is not granted one short of ${target}`)
    assert.ok(computeEarnedBadges({ [stat]: target }).includes(id), `${id} is granted at ${target}`)
  }
})

// The defect that started this: the doc said first_post and helper_5 while every counter behind them was zero.
test('a stored badge the rule does not grant is not earned', () => {
  const stale = { postsCount: 0, commentsCount: 0, badges: ['first_post', 'helper_5', 'pro_supporter'], isPro: true }
  assert.deepEqual(computeEarnedBadges(stale), ['pro_supporter'])
})

// A badge staff granted by hand stays earned, because the rule starts from manualBadges.
test('a manual badge survives a recompute', () => {
  assert.deepEqual(computeEarnedBadges({ manualBadges: ['organized'] }), ['organized'])
})
