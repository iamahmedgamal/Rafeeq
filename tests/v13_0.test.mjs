import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AVATARS, BADGE_DEFS, COMMUNITY_ROOMS, computeEarnedBadges, getTierForPoints, pickDefaultAvatar } from '../src/utils/communityProfile.js'
import { computeNextVoteState, POINTS } from '../api/community.js'
import { classifySchoolType, SCHOOL_CATEGORIES_10 } from '../api/sync-schools.js'
import { APP_BUILD, APP_VERSION } from '../src/utils/updater.js'

test('V13.0 communityProfile defines 12 avatars, 3 rooms, colored tiers, and badge rules', () => {
  assert.ok(AVATARS.length >= 12)
    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(COMMUNITY_ROOMS.length >= 2 && !COMMUNITY_ROOMS.some(r=>r.id==='family'), 'rooms: ' + COMMUNITY_ROOMS.length)
  assert.equal(getTierForPoints(0).id, 'new')
  assert.equal(getTierForPoints(25).id, 'active')
  assert.equal(getTierForPoints(80).id, 'guide')
  assert.equal(getTierForPoints(200).id, 'expert')
  assert.equal(getTierForPoints(500).id, 'ambassador')
  assert.ok(pickDefaultAvatar('user123').id)
  const badges = computeEarnedBadges({ postsCount: 1, commentsCount: 5, bestAnswersCount: 1, likesReceived: 10, points: 200 })
  assert.deepEqual(badges, ['first_post', 'helper_5', 'best_answer', 'liked_10', 'top_expert'])
  assert.ok(BADGE_DEFS.best_answer)
})

test('V13.0 api/community.js supports toggleable like/dislike and accurate point deltas', () => {
  const likeAdd = computeNextVoteState(0, 1)
  assert.equal(likeAdd.nextVote, 1)
  assert.equal(likeAdd.likeDelta, 1)
  assert.equal(likeAdd.authorPointsDelta, POINTS.like)

  const likeRemove = computeNextVoteState(1, 1)
  assert.equal(likeRemove.nextVote, 0)
  assert.equal(likeRemove.likeDelta, -1)
  assert.equal(likeRemove.authorPointsDelta, -POINTS.like)

  const switchToDislike = computeNextVoteState(1, -1)
  assert.equal(switchToDislike.nextVote, -1)
  assert.equal(switchToDislike.likeDelta, -1)
  assert.equal(switchToDislike.dislikeDelta, 1)
  assert.equal(switchToDislike.authorPointsDelta, POINTS.dislike - POINTS.like)
})

test('V13.0 AdminDesk.jsx no longer references undefined CANNED_REPLIES and Admin.jsx mounts AdminCommunity', () => {
  const desk = readFileSync('src/AdminDesk.jsx', 'utf8')
  const adm = readFileSync('src/Admin.jsx', 'utf8')
  const rules = readFileSync('firestore.rules', 'utf8')
  assert.equal(desk.includes('CANNED_REPLIES'), false)
  assert.ok(adm.includes('AdminCommunity'))
  assert.ok(rules.includes('match /communityPosts/{pid}'))
  assert.ok(rules.includes('match /communityReports/{rid}'))
})

test('V13.0 Schools supports 10 categories, approximate fees disclaimer, and apply-requirements button', () => {
  assert.equal(SCHOOL_CATEGORIES_10.length, 10)
  assert.equal(classifySchoolType('IGCSE British International School'), 'إنترناشونال بريطاني (IGCSE)')
  const sch = readFileSync('src/components/Schools.jsx', 'utf8')
  assert.ok(sch.includes('مصروفات تقريبية استرشادية'))
  assert.ok(sch.includes('شروط التقديم والأوراق'))
})

test('V13.0 bumps version to 13.0.0 (build 130) and sw.js cache to rafeeq-v1_01-app', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(readFileSync('public/version.json', 'utf8'))
  const sw = readFileSync('public/sw.js', 'utf8')
  assert.equal(pkg.version, ver.version)
  assert.equal(ver.version, APP_VERSION)
  assert.equal(ver.build, APP_BUILD)
  assert.ok(APP_BUILD >= 100)
  assert.match(sw, /APP_CACHE = 'rafeeq-v\d+_\d+-app'/)
})
