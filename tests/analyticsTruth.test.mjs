import test from 'node:test'
import assert from 'node:assert/strict'
import { recentPresenceCount, providerOf, userActivitySegment, activeUsers, DAY } from '../src/admin/analytics.js'
import { summarizeAccounts } from '../server/_adminStats.js'
const now=Date.parse('2026-11-22T10:00:00Z')
test('recent presence excludes future/invalid records and ages out without a backend update',()=>{
 const rows=[{ts:new Date(now-1000)},{ts:new Date(now-180001)},{ts:new Date(now+3600000)},{ts:'bad'},{}]
 assert.equal(recentPresenceCount(rows,now),1)
 assert.equal(recentPresenceCount(rows,now+181000),0)
})
test('active/dormant filter shares the same valid-past window as activity metrics',()=>{
 const current={lastSeen:new Date(now-1000)},old={lastSeen:new Date(now-31*DAY)},future={lastSeen:new Date(now+1000)}
 assert.equal(userActivitySegment(current,now),'active');assert.equal(userActivitySegment(old,now),'dormant')
 assert.equal(userActivitySegment(future,now),'unknown');assert.equal(userActivitySegment({},now),'unknown')
 assert.equal(activeUsers([current,old,future,{}],now).mau,1)
})
test('legacy email is not proof of a Google account and missing email is not proof of a guest',()=>{
 assert.equal(providerOf({email:'legacy@example.test'}),'unknown');assert.equal(providerOf({}),'unknown')
 for(const provider of ['google.com','password','anonymous'])assert.equal(providerOf({provider}),provider)
})
test('future Auth dates do not count as recent signups or activity',()=>{
 const summary=summarizeAccounts([{createdAt:String(now-1000),lastLoginAt:String(now-500)},{createdAt:String(now+1000),lastLoginAt:String(now+500)}],now)
 assert.equal(summary.total,2);assert.equal(summary.new7,1);assert.equal(summary.new30,1);assert.equal(summary.active30,1)
})
