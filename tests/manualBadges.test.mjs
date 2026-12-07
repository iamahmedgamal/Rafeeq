import test from 'node:test'
import assert from 'node:assert/strict'
import { BADGE_DEFS, EARNED_BADGE_IDS, canGrantBadgeManually, computeEarnedBadges } from '../src/utils/communityProfile.js'

// The defect this guards: a member with nothing to their name could be given أول مشاركة by hand, the award rule starts
// from manualBadges, and every screen then printed it as an achievement nobody achieved.
test('an earned badge cannot be granted by hand', () => {
  for (const id of EARNED_BADGE_IDS) assert.equal(canGrantBadgeManually(id), false, `${id} must not be grantable`)
  assert.equal(canGrantBadgeManually('pro_supporter'), false, 'رفيق برو comes from the subscription')
  assert.equal(canGrantBadgeManually('not_a_badge'), false, 'an id that does not exist is not a grant')
})

test('the badges that exist only to be granted still can be', () => {
  const grantable = Object.values(BADGE_DEFS).filter(b => canGrantBadgeManually(b.id)).map(b => b.id)
  assert.deepEqual(grantable.sort(), ['explorer', 'family_companion', 'organized', 'pro_impact', 'pro_leader', 'vip_founder'])
})

test('a member with zero posts cannot be handed first_post, and a real grant still survives', () => {
  const zero = { postsCount: 0, commentsCount: 0, likesReceived: 0, bestAnswersCount: 0, points: 0 }
  const refused = ['first_post'].filter(id => !canGrantBadgeManually(id))
  assert.deepEqual(refused, ['first_post'])
  assert.deepEqual(computeEarnedBadges(zero), [])
  const granted = ['organized'].filter(id => !canGrantBadgeManually(id))
  assert.deepEqual(granted, [])
  assert.deepEqual(computeEarnedBadges({ ...zero, manualBadges: ['organized'] }), ['organized'])
})
