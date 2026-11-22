import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeAccounts, readDeletionCount, listAllAccounts, MAX_ACCOUNTS_SCANNED } from '../server/_adminStats.js'
import { dailySeries, DAY } from '../src/admin/analytics.js'
import { summarizeAiUsage } from '../src/admin/metricDefinitions.js'
import { referralMetrics } from '../src/admin/referralMetrics.js'

const now = Date.parse('2026-11-22T10:00:00Z')
test('B4 linked memberships are order-independent and deduplicated within an account', () => {
 const a = { providerUserInfo: [{providerId:'password'}, {providerId:'google.com'}, {providerId:'google.com'}] }
 const b = { providerUserInfo: [...a.providerUserInfo].reverse() }
 assert.deepEqual(summarizeAccounts([a], now).byProvider, {'password':1,'google.com':1})
 assert.deepEqual(summarizeAccounts([a], now).byProvider, summarizeAccounts([b], now).byProvider)
 assert.equal(summarizeAccounts([a], now).linkedMultiple,1)
 assert.equal(summarizeAccounts([a], now).total,1)
 assert.equal(summarizeAccounts([a], now).providerMode,'linked-memberships')
})
test('B4 empty metadata, email, phone and custom Auth do not invent a guest or password method', () => {
 const result=summarizeAccounts([{}, {email:'legacy@example.test'}, {phoneNumber:'+201000'}, {customAuth:true}],now)
 assert.deepEqual(result.byProvider,{unknown:4});assert.equal(result.anonymousCount,null);assert.equal(result.customAuth,1)
})
test('B4 unknown provider identifiers cannot change an object prototype', () => {
 const result=summarizeAccounts([{providerUserInfo:[{providerId:'__proto__'},{providerId:'constructor'}]}],now)
 assert.equal(Object.getPrototypeOf(result.byProvider),Object.prototype)
 assert.equal(result.byProvider.__proto__,1);assert.equal(result.byProvider.constructor,1)
})
test('B4 freshest valid login or token mint is used without a bad timestamp masking another', () => {
 const result=summarizeAccounts([
 {lastLoginAt:String(now-1000),lastRefreshAt:new Date(now-40*DAY).toISOString()},
 {lastLoginAt:String(now-1000),lastRefreshAt:'bad'},
 {lastLoginAt:String(now+1000),lastRefreshAt:new Date(now-1000).toISOString()},
 {lastLoginAt:String(now+1000),lastRefreshAt:new Date(now+1000).toISOString()}
 ],now)
 assert.equal(result.active30,3)
})
test('B4 deletion read failure is unavailable, never an invented zero',async()=>{
 for(const response of [new Response('',{status:503}),new Response('',{status:403})]) {
 const result=await readDeletionCount(()=>response);assert.equal(result.deleted,null)
 assert.equal(result.deletedState,response.status===403?'forbidden':'unavailable')
 }
 assert.equal((await readDeletionCount(()=>{throw Error('offline')})).deleted,null)
})
test('B4 deletion response validates the aggregation but preserves confirmed zero',async()=>{
 assert.deepEqual(await readDeletionCount(()=>Response.json([{result:{aggregateFields:{n:{integerValue:'0'}}}}])),{deleted:0,deletedState:'ready'})
 for(const value of [-1,'',null,'NaN','9007199254740993'])assert.equal((await readDeletionCount(()=>Response.json([{result:{aggregateFields:{n:{integerValue:value}}}}]))).deleted,null)
 assert.equal((await readDeletionCount(()=>Response.json({}))).deletedState,'invalid')
})
test('B4 Auth listing rejects malformed account arrays and HTTP failures',async()=>{
 await assert.rejects(listAllAccounts('local','fixture',async()=>Response.json({userInfo:{}})),/Invalid/)
 await assert.rejects(listAllAccounts('local','fixture',async()=>Response.json({userInfo:[null]})),/Invalid/)
 await assert.rejects(listAllAccounts('local','fixture',async()=>new Response('',{status:503})),/503/)
})
test('B4 account pagination remains bounded and declares a full-cap scan partial',async()=>{
 let calls=0
 const result=await listAllAccounts('local','fixture',async(_url,init)=>{
 const request=JSON.parse(init.body);assert.equal(Number(request.offset),calls*500);calls++
 return Response.json({userInfo:Array.from({length:500},(_,i)=>({localId:String((calls-1)*500+i)}))})
 })
 assert.equal(result.users.length,MAX_ACCOUNTS_SCANNED);assert.equal(calls,40);assert.equal(result.truncated,true)
})
test('B4 Cairo chart buckets cross UTC midnight correctly and exclude later same-day events',()=>{
 const clock=Date.parse('2026-11-21T22:30:00Z')
 const series=dailySeries([{ts:'2026-11-21T21:59:59Z'},{ts:'2026-11-21T22:00:00Z'},{ts:'2026-11-21T23:00:00Z'}],r=>r.ts,2,clock)
 assert.deepEqual(series,[{x:'2026-11-21',y:1},{x:'2026-11-22',y:1}])
})
test('B4 Cairo calendar-day series keeps distinct days through daylight-saving changes',()=>{
 for(const clock of ['2026-04-24T01:00:00Z','2026-10-30T01:00:00Z']) {
 const series=dailySeries([],x=>x.ts,90,Date.parse(clock));assert.equal(series.length,90);assert.equal(new Set(series.map(x=>x.x)).size,90)
 }
})
test('B4 AI averages use only actual valid latency samples, including a legitimate zero',()=>{
 const result=summarizeAiUsage([{latencyMs:100,ok:true},{latencyMs:200,fallbackUsed:true},{},{latencyMs:-1},{latencyMs:'300'},{latencyMs:Infinity},{latencyMs:0}])
 assert.equal(result.avgMs,100);assert.equal(result.latencySamples,3);assert.equal(result.total,7);assert.equal(result.ok,1);assert.equal(result.fallback,1)
 assert.equal(summarizeAiUsage([]).avgMs,null);assert.equal(summarizeAiUsage(null).total,null)
})
const profiles=[{uid:'a',referralCode:'A',referralsCount:100,points:20},{uid:'b',referralCode:'B',referralsCount:0,points:0}]
const row=(extra={})=>({inviterUid:'a',inviteeUid:'x',status:'registered',inviterBonus:0,inviteeBonus:0,...extra})
test('B4 an explicit zero referral award stays zero instead of using the current reward rate',()=>{
 const result=referralMetrics(profiles,[row()]);assert.equal(result.points,0);assert.equal(result.holders[0].referralPoints,0)
 assert.equal(result.holders[0].count,1);assert.equal(result.holders[0].profileCount,100)
})
test('B4 missing historical referral awards are unknown with a separately labelled known subtotal',()=>{
 const result=referralMetrics(profiles,[row({inviterBonus:undefined,inviteeBonus:5}),row({inviteeUid:'y',inviterBonus:10,inviteeBonus:0})])
 assert.equal(result.points,null);assert.equal(result.knownPoints,15);assert.equal(result.missingBonuses,1)
 assert.equal(result.holders[0].referralPoints,null);assert.equal(result.holders[0].knownPoints,10)
})
test('B4 unsuccessful, self and incomplete referral rows do not inflate successful counts',()=>{
 const result=referralMetrics(profiles,[row(),row({status:'pending'}),row({inviteeUid:'a'}),row({inviterUid:''})])
 assert.equal(result.total,1);assert.equal(result.excludedRows,3)
})
test('B4 unloaded referral source is not an empty successful dataset',()=>{
 const result=referralMetrics(profiles,null);assert.equal(result.total,null);assert.equal(result.points,null);assert.equal(result.holders[0].count,null)
 const empty=referralMetrics(profiles,[]);assert.equal(empty.total,0);assert.equal(empty.points,0)
})
