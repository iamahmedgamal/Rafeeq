import test from 'node:test'
import assert from 'node:assert/strict'
import {adminSourcesForTab,selectAdminReaders} from '../src/admin/readBudget.js'
import {PAGE_SIZE} from '../src/admin/pagedSources.js'
import {pendingAdminSources,sourceHasData} from '../src/admin/sourceStatus.js'
test('cold non-metric tab requests only settings; users avoids events/payment/AI',()=>{
 const readers=Object.fromEntries(['settings','users','profiles','subs','events','payments','redemptions','ai','staff','tokens','eventsTotal','installs','usersTotal','subsCount'].map(k=>[k,()=>{}]))
 assert.deepEqual(Object.keys(selectAdminReaders(readers,'website')),['settings'])
 assert.deepEqual(new Set(Object.keys(selectAdminReaders(readers,'users'))),new Set(['settings','users','usersTotal','subsCount']))
 assert.equal(1+PAGE_SIZE+2,53,'a users-tab open is settings, one users page and the two counts; the records of those 50 people are looked up by id afterwards, not by reading two more 50-document pages')
 assert.deepEqual(adminSourcesForTab('home'),['settings','subsCount'],'the overview asks for a count, not the subscription page')
})
test('targeted refresh preserves independent source freshness and quota failure is never zero',()=>{
 const previous={sources:{settings:'ready',users:'quota',profiles:'ready'},usersLoaded:false,profilesLoaded:true,paymentsLoaded:true,st:{events:12,installs:4,usersTotal:99},tokensCount:9}
 const next=pendingAdminSources(previous,{profiles:()=>{}})
 assert.equal(next.sources.users,'quota');assert.equal(next.usersLoaded,false)
 assert.equal(next.profilesLoaded,false);assert.equal(next.paymentsLoaded,true)
 assert.equal(next.st.usersTotal,99);assert.equal(next.tokensCount,9)
 assert.equal(sourceHasData('not_requested'),false)
})

test('AI identities use shared caches but its own log reader owns usage logs',()=>{
 assert.deepEqual(adminSourcesForTab('ai'),['settings','users','profiles'])
})

test('cold Releases requests its actual shared release sample dependencies',()=>{assert.deepEqual(adminSourcesForTab('releases'),['settings','users','usersTotal'])})

// A limit constant nothing reads is a claim, not a bound. The page bound is PAGE_SIZE, and the one label that used to
// print the old table now prints it.
test('readBudget carries no decorative limit and the overview label prints the real page size',async()=>{
 const rb=await import('node:fs').then(fs=>fs.readFileSync('src/admin/readBudget.js','utf8'))
 const admin=await import('node:fs').then(fs=>fs.readFileSync('src/Admin.jsx','utf8'))
 assert.ok(!/export const SOURCE_LIMITS/.test(rb),'the unenforced limit table is gone')
 assert.ok(!/SOURCE_LIMITS/.test(admin),'and nothing imports it')
 assert.ok(admin.includes("at('{n} دفع معلّق من آخر {size} طلب',{n:pendingPays,size:PAGE_SIZE})"),'the pending-payment label names the page it counted')
 // 24 Dec 2026: the reader is now behind the payments permission, because firestore.rules gives a subscription to that
 // permission only (money path review, item 4). What this guards is unchanged: the Pro number is one server count, not a
 // filtered sample.
 assert.ok(admin.includes("subsCount:canReadPayments?()=>cnt(query(col('subscriptions'),where('tier','==','pro'),where('status','==','active'))):null"),'the Pro number is one server count')
})
