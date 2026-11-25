import test from 'node:test'
import assert from 'node:assert/strict'
import {refreshSharedGold,GOLD_REFRESH_MS} from '../server/_localGold.js'
import {validLocalGold,prepareLocalGold} from '../src/utils/localGoldPreparation.js'
const now=Date.parse('2026-11-25T14:00:00Z')
const payload={schemaVersion:1,generatedAt:new Date(now).toISOString(),assets:[{slug:'gold-21k',category:'metals',kind:'metal',market:'competitive',unit:'EGP/g',observedAt:new Date(now).toISOString(),freshness:{state:'fresh',stale:false},sellers:[{seller:'iSagha',buy:100,sell:105}]}]}
function storage(upstream){let row=null,calls=0;return {deps:{now,read:async()=>row,reserve:async(expected,fields)=>{if(expected!==row)return null;row={state:{...row?.state,...fields},version:1};return 1},finish:async(v,fields)=>{row.state={...row.state,...fields};return true},upstream:async()=>{calls++;return upstream()}},calls:()=>calls,row:()=>row}}
test('gold reserves shared hourly slot and caches validated dealer quotes without repeats',async()=>{
 const s=storage(()=>({ok:true,body:payload})),first=await refreshSharedGold(s.deps)
 assert.ok(validLocalGold(first.snapshot,now));assert.equal(first.stale,false)
 await refreshSharedGold({...s.deps,now:now+1000});assert.equal(s.calls(),1);assert.equal(s.row().state.retryAtMs,now+GOLD_REFRESH_MS)
 assert.equal(validLocalGold({...first.snapshot,sourceUrl:'invalid'},now),false)
 assert.equal(validLocalGold(first.snapshot,now+86400001),false)
})
test('failed gold calls consume hourly slot and429 honors a longer retry, not automatic replay',async()=>{
 const s=storage(()=>({ok:false,status:429,retryAfter:'7200'}));assert.equal((await refreshSharedGold(s.deps)).snapshot,null)
 await refreshSharedGold({...s.deps,now:now+GOLD_REFRESH_MS});assert.equal(s.calls(),1);assert.equal(s.row().state.retryAtMs,now+7200000)
})
test('gold CAS loser never calls provider and failed persistence does not claim new data',async()=>{
 let calls=0;const deps={now,read:async()=>null,reserve:async()=>null,finish:async()=>true,upstream:async()=>{calls++;return {ok:true,body:payload}}}
 assert.equal((await refreshSharedGold(deps)).snapshot,null);assert.equal(calls,0)
 deps.reserve=async()=>1;deps.finish=async()=>false;assert.equal((await refreshSharedGold(deps)).snapshot,null)
})
test('gold stale fallback remains marked and never exceeds24h validity',async()=>{
 const snapshot=prepareLocalGold(payload,now),deps={now:now+GOLD_REFRESH_MS+1,read:async()=>({state:{snapshot}}),reserve:async()=>1,finish:async()=>true,upstream:async()=>{throw Error('offline')}}
 assert.equal((await refreshSharedGold(deps)).stale,true);assert.ok((await refreshSharedGold(deps)).snapshot)
 assert.equal((await refreshSharedGold({...deps,now:now+86400001})).snapshot,null)
})
