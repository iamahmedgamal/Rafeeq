import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {overviewSourceOutcome,recordOverviewQuota,overviewQuotaStatus,runOverviewFamilies,purgeLegacyOverviewEvents} from '../src/admin/overviewQuota.js'
import {readAdminSource} from '../src/admin/sourceStatus.js'
import {QUOTA_BACKOFF_MS} from '../src/admin/refreshPolicy.js'
const parent = readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8')

test('real error classification propagates mixed aggregation quota and stops subsequent mock reads',async()=>{
  const gate={},calls=[]
  const load=async id=>{
    calls.push(id)
    const result=overviewSourceOutcome({
      successful:await readAdminSource(async()=>42),
      quota:await readAdminSource(async()=>{throw {code:'firestore/resource-exhausted'}})
    })
    if(result.state==='quota')recordOverviewQuota(gate,1000)
    return result
  }
  const cycle=await runOverviewFamilies(['users','counts','queues','release'],load,()=>!overviewQuotaStatus(gate,1001).ok)
  assert.equal(cycle.state,'quota');assert.deepEqual(calls,['users'])
  assert.equal(overviewQuotaStatus(gate,1000+QUOTA_BACKOFF_MS-1).ok,false)
  assert.equal(overviewQuotaStatus(gate,1000+QUOTA_BACKOFF_MS).ok,true)
})
test('a quota already recorded in the parent starts no family on revisit',async()=>{
  const gate={};recordOverviewQuota(gate,1000)
  let calls=0
  const result=await runOverviewFamilies(['users','counts'],async()=>{calls++},()=>!overviewQuotaStatus(gate,1001).ok)
  assert.equal(result.state,'quota');assert.equal(calls,0)
})
test('permission failures, zero and timeouts are not fabricated quota; later families still settle',async()=>{
  const calls=[],timeouts=[]
  const result=await runOverviewFamilies(['users','counts','queues'],async id=>{
    calls.push(id)
    if(id==='users')return overviewSourceOutcome({count:{state:'ready',value:0},restricted:{state:'forbidden',value:null}})
    if(id==='counts')return {timedOut:true,state:'timeout'}
    return overviewSourceOutcome({})
  },()=>false,id=>timeouts.push(id))
  assert.equal(result.state,'settled');assert.deepEqual(calls,['users','counts','queues']);assert.deepEqual(timeouts,['counts'])
  assert.equal(overviewSourceOutcome(undefined).state,'not_requested')
})
test('legacy private event cache is discarded without parsing raw values or touching unrelated keys',()=>{
  // 'rfq_overview_events_v1' is the key the removed writer actually used (one bare key, no colon); the v2 form is
  // here so a future writer that does use a colon is still cleared.
  const keys=['keep','rfq_overview_events_v1','rfq_overview_events_v2:a','rfq_overview_events_v2:b','rfq_overview_events_v10:keep','unrelated']
  const storage={get length(){return keys.length},key:i=>keys[i],removeItem:k=>keys.splice(keys.indexOf(k),1),getItem(){throw Error('must not read old raw payload')}}
  purgeLegacyOverviewEvents(storage)
  assert.deepEqual(keys,['keep','rfq_overview_events_v10:keep','unrelated'])
  assert.doesNotThrow(()=>purgeLegacyOverviewEvents({get length(){throw Error('blocked storage')}}))
  assert.doesNotMatch(overview,/sessionStorage/)
})
test('actual parent/overview wiring shares quota gate, propagates result and preserves ticket/sample cache',()=>{
  assert.match(parent,/overviewQuota=useRef\(\{\}\)/)
  assert.match(parent,/if\(!overviewQuotaStatus\(overviewQuota.current\).ok\)\{setMsg\([\s\S]*?return \{state:'quota'/)
  assert.match(parent,/const outcome=overviewSourceOutcome\(result\)[\s\S]*?return outcome/)
  assert.match(parent,/quotaGate=\{overviewQuota\}/)
  assert.match(overview,/result=await onRefresh\(family.sources\)/)
  assert.match(overview,/result=overviewSourceOutcome\(Object.fromEntries\(rows\)\)/)
  assert.match(overview,/runOverviewFamilies\(AUTO_FAMILIES/)
  assert.match(overview,/initialCache\?\.ticketCount/)
  assert.match(overview,/initialCache\?\.eventsCap/)
  assert.match(overview,/if\(result.value\)\{setEvents\(result.value\);setEventsStale\(false\);setEventsCap\(EVENTS_SAMPLE_LARGE\)\}/)
  assert.doesNotMatch(overview,/quotaAt===0\)setEventsCap/)
})
