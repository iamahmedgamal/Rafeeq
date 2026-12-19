import test from 'node:test'
import assert from 'node:assert/strict'
import { FX_MONTHLY_CAP, FX_REFRESH_MS, fxRefreshDecision, refreshSharedFx, validStoredFx } from '../server/_exchangeRates.js'
const now=Date.UTC(2026,10,22,20)
const fixture=()=>['USD','EUR','SAR','AED','GBP','KWD'].map(currency=>({currency,unit:1,cbe:{buy:50,sell:51,updated_at:new Date(now-1800000).toISOString()},banks:[]}))
function store(initial=null){let row=initial,seq=initial?1:0,calls=0;return {read:async()=>row&&structuredClone(row),reserve:async(old,fields)=>{if(old?.version!==row?.version)return null;row={state:fields,version:String(++seq)};return row.version},finish:async(version,fields)=>{if(version!==row?.version)return false;row={state:{...row.state,...fields},version:String(++seq)};return true},upstream:async()=>{calls++;return {ok:true,status:200,body:fixture()}},row:()=>row,calls:()=>calls}}
test('shared FX CAS race makes one upstream request and keeps durable reservation',async()=>{const s=store();await Promise.all(Array.from({length:25},()=>refreshSharedFx({...s,now})));assert.equal(s.calls(),1);assert.equal(s.row().state.attempts,1);assert.equal(validStoredFx(s.row().state.snapshot,now),true)})
test('shared FX enforces hourly monotonic refresh and serves successful cache',async()=>{const s=store();const first=await refreshSharedFx({...s,now});assert.equal(first.stale,false);const second=await refreshSharedFx({...s,now:now+FX_REFRESH_MS-1});assert.equal(s.calls(),1);assert.equal(second.reason,'cache');await refreshSharedFx({...s,now:now+FX_REFRESH_MS});assert.equal(s.calls(),2)})
test('shared FX failures and crashes consume reserved quota/slot without retry loops',async()=>{const s=store();const result=await refreshSharedFx({...s,upstream:async()=>{throw Error('offline')},now});assert.equal(result.snapshot,null);assert.equal(s.row().state.attempts,1);assert.equal((await refreshSharedFx({...s,now:now+1000})).reason,'waiting');assert.equal(s.calls(),0)})
test('a retry-after is clamped to an hour, and a stored far-future retry cannot switch the rate off',async()=>{
  const {FX_RETRY_CEILING_MS}=await import('../server/_exchangeRates.js')
  const week=7*24*3600
  const s=store()
  let attempts=0
  await refreshSharedFx({...s,upstream:async()=>{attempts++;return {ok:false,status:429,retryAfter:String(week)}},now})
  assert.equal(s.row().state.retryAtMs,now+FX_RETRY_CEILING_MS,'seven days becomes one hour')
  assert.equal((await refreshSharedFx({...s,now:now+FX_RETRY_CEILING_MS-1})).reason,'waiting')
  assert.equal(attempts,1,'the hour is respected, and it is one hour not seven days')
  // A value written before the ceiling existed must not keep blocking either.
  const legacy=store({state:{month:'2026-11',attempts:1,lastAttemptMs:now-3600000,retryAtMs:now+6*24*3600000},version:'1'})
  const after=await refreshSharedFx({...legacy,now:now+FX_RETRY_CEILING_MS})
  assert.equal(after.reason,'refreshed','a six-day-old wait no longer blocks after the ceiling')
  assert.equal(legacy.calls(),1)
})

test('shared FX respects429Retry-After beyond normal refresh and never caches error data',async()=>{const s=store();await refreshSharedFx({...s,upstream:async()=>({ok:false,status:429,retryAfter:'3600'}),now});assert.equal(s.row().state.retryAtMs,now+3600000);assert.equal((await refreshSharedFx({...s,now:now+FX_REFRESH_MS-1})).reason,'waiting');assert.equal(s.calls(),0)})
test('shared FX quota cap and month rollover are fail closed for malformed state',()=>{assert.equal(fxRefreshDecision({month:'2026-11',attempts:FX_MONTHLY_CAP},now).reason,'quota');assert.equal(fxRefreshDecision({month:'2026-11',attempts:-1},now).allow,false);assert.equal(fxRefreshDecision({month:'2026-12',attempts:1},now).allow,false);assert.equal(fxRefreshDecision({month:'2026-10',attempts:4500},now).attempts,1);assert.equal(fxRefreshDecision({month:'2026-11',attempts:1,lastAttemptMs:now+3600000},now).allow,false)})
test('shared FX does not claim refresh success when durable snapshot write fails',async()=>{const s=store();const result=await refreshSharedFx({...s,finish:async()=>false,now});assert.equal(result.snapshot,null);assert.equal(result.reason,'storage');assert.equal(s.row().state.attempts,1)})

test('shared FX rejects corrupted stored snapshots and bounds explicit closed-market carry',async()=>{const s=store();const value=(await refreshSharedFx({...s,now})).snapshot;assert.equal(validStoredFx({...value,effectiveAt:{}},now),false);assert.equal(validStoredFx(value,now+86400000),true);assert.equal(validStoredFx(value,now+2*86400000+60000),false);assert.equal(validStoredFx({...value,source:'exchangerate.dev'},now),false)})
test('shared FX does not hide a failed attempt behind an hour of waiting',async()=>{const s=store();const ok=await refreshSharedFx({...s,now});assert.equal(ok.reason,'refreshed');const failed=await refreshSharedFx({...s,upstream:async()=>({ok:false,status:500}),now:now+FX_REFRESH_MS});assert.equal(failed.reason,'unavailable');assert.equal(failed.detail,'upstream_500');const again=await refreshSharedFx({...s,now:now+FX_REFRESH_MS+60000});assert.equal(again.reason,'refreshed');assert.equal(s.calls(),2)})
test('the last published rate is served on a weekend, marked stale and dated, and dropped after four days',async()=>{
  const {normalizeGenehFx}=await import('../src/utils/genehFx.js')
  const at=(ms)=>['USD','EUR','SAR','AED','GBP','KWD'].map(currency=>({currency,unit:1,cbe:{buy:50,sell:51,updated_at:new Date(ms).toISOString()},banks:[]}))
  const thursday=now-60*3600*1000
  const snapshot=normalizeGenehFx(at(thursday),thursday)
  const s=store({state:{snapshot,month:'2026-11',attempts:1,lastAttemptMs:thursday,lastSuccessMs:thursday},version:'1'})
  const served=await refreshSharedFx({...s,upstream:async()=>({ok:true,status:200,body:at(thursday)}),now})
  assert.equal(served.snapshot?.rates?.USD,51,'a Thursday rate is still shown on Saturday')
  assert.equal(served.stale,true,'and it is marked stale')
  assert.equal(served.providerUpdatedAt,new Date(thursday).toISOString(),'with the day it was published')
  const old=now-120*3600*1000
  const oldSnapshot=normalizeGenehFx(at(old),old)
  const s2=store({state:{snapshot:oldSnapshot,month:'2026-11',attempts:1,lastAttemptMs:old,lastSuccessMs:old},version:'1'})
  const gone=await refreshSharedFx({...s2,upstream:async()=>({ok:true,status:200,body:at(old)}),now})
  assert.equal(gone.snapshot,null,'past four days it is an archive, not a price')
})

test('a failed refresh records when it happened, so the answer dates the outage',async()=>{const s=store();await refreshSharedFx({...s,upstream:async()=>{throw Error('invalid')},now});const waiting=await refreshSharedFx({...s,now:now+1000});assert.equal(waiting.reason,'waiting');assert.equal(waiting.detail,'invalid');assert.equal(waiting.lastFailureAt,now);assert.equal(waiting.snapshot,null)})
test('shared FX says why it is waiting instead of a bare waiting',async()=>{const s=store();await refreshSharedFx({...s,upstream:async()=>({ok:false,status:503}),now});const w=await refreshSharedFx({...s,now:now+1000});assert.equal(w.reason,'waiting');assert.equal(w.detail,'upstream_503')})
