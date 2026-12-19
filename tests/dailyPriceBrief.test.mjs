import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareLocalGold} from '../src/utils/localGoldPreparation.js'
import {dailyGoldBrief} from '../src/utils/dailyPriceBrief.js'
import {dispatchDailyGold} from '../server/_dailyPriceBrief.js'
const now=Date.parse('2026-11-25T09:00:00Z'),t=new Date(now).toISOString(),snapshot=prepareLocalGold({schemaVersion:1,generatedAt:t,assets:[{slug:'gold-21k',category:'metals',kind:'metal',market:'competitive',unit:'EGP/g',observedAt:t,freshness:{state:'fresh',stale:false},sellers:[{seller:'iSagha',buy:100,sell:105}]}]},now)
test('daily price carries current Cairo source date/basis/deeplink and refuses previousday or older3h',()=>{
 assert.equal(dailyGoldBrief(snapshot,now).data.targetTab,'abroad');// 19 Dec 2026: Muse's reviewed copy names the source as «(iSagha)» instead of «آي صاغة», so the test asks the
  // question that still matters - the body names where the number came from - rather than the old spelling.
  assert.match(dailyGoldBrief(snapshot,now).body,/iSagha/)
 assert.equal(dailyGoldBrief(snapshot,now+10800001),null);assert.equal(dailyGoldBrief(snapshot,now+86400000),null)
})
test('daily sending defaults disabled, needs fresh data, opt-in, claim and current token',async()=>{
 let sends=0;const row={uid:'one',token:'synthetic',dailyGoldOptIn:true},claims=new Set(),deps={snapshot,now,list:async()=>[row,{...row,uid:'duplicate'}, {...row,uid:'off',token:'other',dailyGoldOptIn:false}],claim:async(uid,day)=>{const key=uid+day;if(claims.has(key))return false;claims.add(key);return true},readCurrent:async()=>row,send:async()=>{sends++;return {ok:true}},record:async()=>{}}
 assert.equal((await dispatchDailyGold(deps)).state,'disabled');assert.equal(sends,0)
 assert.equal((await dispatchDailyGold({...deps,enabled:true})).sent,1)
 await dispatchDailyGold({...deps,enabled:true});assert.equal(sends,1)
 assert.equal((await dispatchDailyGold({...deps,enabled:true,now:now+86400000})).state,'no_fresh_price')
})
test('opt-out after reservation prevents send and uncertain transport is not retried',async()=>{
 let calls=0,claimed=false,current={dailyGoldOptIn:false,token:'synthetic'};const deps={enabled:true,snapshot,now,list:async()=>[{uid:'one',token:'synthetic',dailyGoldOptIn:true}],claim:async()=>{if(claimed)return false;claimed=true;return true},readCurrent:async()=>current,send:async()=>{calls++;throw Error('uncertain')},record:async()=>{}}
 await dispatchDailyGold(deps);assert.equal(calls,0);claimed=false;current.dailyGoldOptIn=true
 assert.equal((await dispatchDailyGold(deps)).unconfirmed,1);await dispatchDailyGold(deps);assert.equal(calls,1)
})
test('daily fanout bound and timer do not turn a pilot into unbounded work',async()=>{
 let listCalls=0,sendCalls=0;const deps={enabled:true,snapshot,now,maxRecipients:2,maxDurationMs:0,list:async limit=>{listCalls=limit;return [{uid:'one',token:'one',dailyGoldOptIn:true}]},claim:async()=>true,readCurrent:async()=>({dailyGoldOptIn:true,token:'one'}),send:async()=>{sendCalls++;return {ok:true}},record:async()=>{}}
 assert.equal((await dispatchDailyGold(deps)).state,'time_limited');assert.equal(sendCalls,0);assert.equal(listCalls,2)
})
