import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {profileCounterPatch} from '../server/_profileCounters.js'

const current={postsCount:9,commentsCount:13,likesReceived:1,points:23,badges:['first_post','helper_5','pro_supporter'],manualBadges:[],isPro:true}
const base={current,next:{postsCount:0,commentsCount:0,likesReceived:0},reason:'  تصفير عدّادات محتوى تجريبي  ',actor:'iamahmedgamal.ag@gmail.com'}

test('counter correction writes exactly the three counters, with before and after in the audit',()=>{
  const patch=profileCounterPatch(base)
  assert.deepEqual(patch.fields.postsCount,0)
  assert.deepEqual(patch.fields.commentsCount,0)
  assert.deepEqual(patch.fields.likesReceived,0)
  assert.deepEqual(patch.audit.before,{postsCount:9,commentsCount:13,likesReceived:1,badges:['first_post','helper_5','pro_supporter']})
  assert.deepEqual(patch.audit.after,{postsCount:0,commentsCount:0,likesReceived:0,badges:['pro_supporter']})
  assert.equal(patch.audit.action,'admin_profile_counters')
  assert.equal(patch.audit.reason,'تصفير عدّادات محتوى تجريبي')
  assert.equal(patch.audit.actor,'iamahmedgamal.ag@gmail.com')
  assert.ok(!('points' in patch.fields))
})

test('badges earned from the corrected stats are recomputed and manual badges survive',()=>{
  const patch=profileCounterPatch({...base,current:{...current,manualBadges:['vip_supporter'],badges:['first_post','helper_5','vip_supporter']}})
  assert.deepEqual(patch.fields.badges,['vip_supporter','pro_supporter'])
  assert.deepEqual(patch.audit.before.badges,['first_post','helper_5','vip_supporter'])
})

test('badges are left out of the write when they do not change',()=>{
  const patch=profileCounterPatch({...base,current:{...current,badges:['pro_supporter'],manualBadges:[]}})
  assert.ok(!('badges' in patch.fields))
  assert.ok(!('badges' in patch.audit.before))
})

test('a field that is not one of the three counters is refused',()=>{
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:0,points:0}}),/مش من العدّادات/)
  assert.throws(()=>profileCounterPatch({...base,next:{badges:[]}}),/مش من العدّادات/)
  assert.throws(()=>profileCounterPatch({...base,next:{}}),/عدّاد واحد/)
})

test('negative, fractional, oversized and non-numeric values are refused',()=>{
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:-1}}),/عدد صحيح/)
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:1.5}}),/عدد صحيح/)
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:'0'}}),/عدد صحيح/)
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:1e7}}),/عدد صحيح/)
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:null}}),/عدد صحيح/)
})

test('a written reason is required and a no-op is refused',()=>{
  assert.throws(()=>profileCounterPatch({...base,reason:'   '}),/سبب التصحيح/)
  assert.throws(()=>profileCounterPatch({...base,reason:'x'.repeat(201)}),/200/)
  assert.throws(()=>profileCounterPatch({...base,next:{postsCount:9}}),/مفيش تغيير/)
})

test('only the counters that actually change are written',()=>{
  const patch=profileCounterPatch({...base,next:{postsCount:0,likesReceived:1}})
  assert.equal(patch.fields.postsCount,0)
  assert.ok(!('commentsCount' in patch.fields))
  assert.ok(!('likesReceived' in patch.fields))
  assert.equal(patch.audit.before.postsCount,9)
  assert.ok(!('commentsCount' in patch.audit.before))
  // first_post is earned from postsCount, so it goes when the posts go; the other earned badges stay
  assert.deepEqual(patch.fields.badges,['helper_5','pro_supporter'])
})

test('the staff action needs the settings permission and writes its audit row in the same commit',()=>{
  const file=fs.readFileSync('api/community.js','utf8')
  // 2026-12-09: the referral backfill joined the same settings branch; 2026-12-21 moved every admin action onto its
  // own permission in STAFF_PERM. The guarantee is unchanged: granting Pro and correcting counters both need
  // settings, and neither is reached through a shared list that any one box opens.
  assert.match(file, /admin_grant_pro: 'settings'/)
  assert.match(file, /admin_correct_counters: 'settings'/)
  assert.match(file, /admin_referral_backfill: 'settings'/)
  const block=file.split("if (action === 'admin_correct_counters')")[1].split("if (action === 'admin_grant_pro')")[0]
  assert.ok(block.includes('profileCounterPatch'))
  assert.ok(block.includes('expectedCounters'))
  assert.ok(block.indexOf('auditLog/')<block.indexOf('`${base}:commit`'))
  assert.ok(block.includes('updateTime: currentRaw.updateTime'))
  assert.ok(!block.includes('adminPointsLedgerWrite'))
  assert.match(block, /fields: \{ \.\.\.toFsDoc\(\{ \.\.\.patch\.audit, targetUid \}\), ts: \{ timestampValue: nowIso \} \} \} \}/, 'Firestore audit timestamp must be a document field, not a sibling write property')
})
