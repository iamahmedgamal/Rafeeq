import test from 'node:test'
import assert from 'node:assert/strict'
import {purgeAuthorCounterPatch} from '../server/_communityPurge.js'

// The document this was written against: communityProfiles/z5uJeoJjKrOZnWk9T3ZeJVegrTB2 on Dec 7 2026, after nine
// test posts were purged and nothing corrected the counters those posts had earned.
const live={postsCount:9,commentsCount:13,likesReceived:1,points:0,badges:['first_post','helper_5','pro_supporter'],manualBadges:[],isPro:true}

test('purging the last post drops the counter to zero and withdraws first_post',()=>{
  const patch=purgeAuthorCounterPatch({profile:live,remainingPosts:0})
  assert.deepEqual(patch.fields,{postsCount:0,badges:['helper_5','pro_supporter']})
  assert.deepEqual(patch.audit.before,{postsCount:9,badges:['first_post','helper_5','pro_supporter']})
  assert.deepEqual(patch.audit.after,{postsCount:0,badges:['helper_5','pro_supporter']})
})

test('the counter follows the rows that are left, not the stored number',()=>{
  assert.equal(purgeAuthorCounterPatch({profile:live,remainingPosts:3}).fields.postsCount,3)
  assert.equal(purgeAuthorCounterPatch({profile:{...live,postsCount:9},remainingPosts:-1}).fields.postsCount,0)
  assert.equal(purgeAuthorCounterPatch({profile:{...live,postsCount:9},remainingPosts:2.7}).fields.postsCount,2)
})

test('an author with a post left keeps first_post and writes no badges',()=>{
  const patch=purgeAuthorCounterPatch({profile:{...live,postsCount:2},remainingPosts:1})
  assert.deepEqual(patch.fields,{postsCount:1})
  assert.ok(!('badges' in patch.audit.before))
})

test('a manual badge survives the withdrawal',()=>{
  const patch=purgeAuthorCounterPatch({profile:{...live,postsCount:1,manualBadges:['vip_supporter'],badges:['first_post','vip_supporter','helper_5','pro_supporter']},remainingPosts:0})
  assert.deepEqual(patch.fields.badges,['vip_supporter','helper_5','pro_supporter'])
})

test('comments are untouched: a post purge cannot change what the comments counter earned',()=>{
  const patch=purgeAuthorCounterPatch({profile:live,remainingPosts:0})
  assert.ok(!('commentsCount' in patch.fields))
  assert.ok(!('points' in patch.fields))
})

test('nothing is written when the stored counter already matches the rows',()=>{
  assert.equal(purgeAuthorCounterPatch({profile:{...live,postsCount:0},remainingPosts:0}),null)
})

test('a profile with no counter yet is written from zero',()=>{
  const patch=purgeAuthorCounterPatch({profile:{},remainingPosts:2})
  assert.deepEqual(patch.fields,{postsCount:2,badges:['first_post']})
  assert.deepEqual(patch.audit.before,{postsCount:0,badges:[]})
  assert.equal(purgeAuthorCounterPatch({profile:{},remainingPosts:0}),null)
})
