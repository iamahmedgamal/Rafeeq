import test from 'node:test'
import assert from 'node:assert/strict'
import {adminSourcesForTab,selectAdminReaders,SOURCE_LIMITS} from '../src/admin/readBudget.js'
import {pendingAdminSources,sourceHasData} from '../src/admin/sourceStatus.js'
test('cold non-metric tab requests only settings; users avoids events/payment/AI',()=>{
 const readers=Object.fromEntries(['settings','users','profiles','events','payments','redemptions','ai','staff','tokens','eventsTotal','installs','usersTotal'].map(k=>[k,()=>{}]))
 assert.deepEqual(Object.keys(selectAdminReaders(readers,'website')),['settings'])
 assert.deepEqual(new Set(Object.keys(selectAdminReaders(readers,'users'))),new Set(['settings','users','profiles','usersTotal']))
 assert.equal(SOURCE_LIMITS.users+SOURCE_LIMITS.profiles+SOURCE_LIMITS.settings,2001)
 assert.deepEqual(adminSourcesForTab('home'),['settings','subs'])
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
