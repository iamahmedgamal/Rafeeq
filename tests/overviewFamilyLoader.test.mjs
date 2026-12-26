import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {selectAdminReaders} from '../src/admin/readBudget.js'
import {pendingAdminSources,sourceHasData,readAdminSource} from '../src/admin/sourceStatus.js'
import {summarizeAiUsage} from '../src/admin/metricDefinitions.js'
import {OVERVIEW_FAMILIES} from '../src/admin/overviewFamilies.js'
import {overviewQuotaStatus,overviewSourceOutcome,recordOverviewQuota} from '../src/admin/overviewQuota.js'

function actualLoader({quotaOnPage=false}={}) {
  const src=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
  const start=src.indexOf('const loadStatic=async'),end=src.indexOf('\n  useEffect(()=>()=>{loadRevision.current++',start)
  const body=src.slice(start,end)
  const calls=[],messages=[],dataSnapshot={current:{sources:{},st:{},users:[],cProfs:[],payReqs:[],staff:[],events:[],redemptions:[]}}
  const refs={activeLoad:{current:false},queuedLoad:{current:[]},loadRevision:{current:0},settingsLoadGuard:{current:{}},settingsRaw:{current:{}},dataSnapshot,overviewQuota:{current:{}}}
  const mocks={selectAdminReaders,pendingAdminSources,sourceHasData,readAdminSource,summarizeAiUsage,overviewQuotaStatus,overviewSourceOutcome,recordOverviewQuota,...refs,
    selectedTab:'home',can:()=>true,s:{},role:'owner',setStaticLoading:()=>{},setD:()=>{},setAiStats:()=>{},setSettingsReady:()=>{},
    setMsg:msg=>messages.push(msg),at:msg=>msg,
    col:name=>({name}),cnt:async q=>{calls.push(q.name||q[0]?.name);return 0},
    rows:async q=>{calls.push(q.name||q[0]?.name);return[]},
    readPage:async(_key,ref)=>{calls.push(ref.name||ref[0]?.name);if(quotaOnPage)throw {code:'resource-exhausted'};return[]},
    query:(...a)=>a,where:(...a)=>a,orderBy:(...a)=>a,limit:(...a)=>a,documentId:()=> 'id',
    getDocFromServer:async()=>{throw Error('Unexpected settings')},doc:()=>{},db:{},
    LAUNCH_CUTOFF_DATE:new Date('2026-12-02T19:43:00Z'),LAUNCH_CUTOFF_ISO:'2026-12-02T19:43:00.000Z',SOURCE_LIMITS:{payments:200},PAGE_SIZE:50}
  return {run:new Function(...Object.keys(mocks),body+';return loadStatic')(...Object.values(mocks)),calls,messages,dataSnapshot,refs}
}

test('actual Admin loadStatic executes only selected family readers without settings or unrelated sources',async()=>{
  for(const family of OVERVIEW_FAMILIES.filter(f=>f.sources.length)){
    const {run,calls,dataSnapshot,refs}=actualLoader()
    await run(false,family.sources)
    const expected={users:['users'],profilesPayments:['paymentRequests','communityProfiles'],ai:['aiUsageLogs'],counts:['events','events','events','users','fcmTokens']}[family.id]
    assert.deepEqual(calls,expected,family.id)
    assert.ok(!Object.hasOwn(dataSnapshot.current.sources,'settings'))
    assert.equal(refs.activeLoad.current,false)
  }
})

test('actual Admin loadStatic returns quota and does not issue a new query on a subsequent tab/family read',async()=>{
  const {run,calls,dataSnapshot,refs,messages}=actualLoader({quotaOnPage:true})
  assert.equal((await run(false,['users'])).state,'quota')
  assert.equal(dataSnapshot.current.sources.users,'quota')
  assert.ok(refs.overviewQuota.current.quotaAt>0)
  assert.deepEqual(calls,['users'])
  assert.equal((await run(false,['eventsTotal','settings'])).state,'quota')
  assert.deepEqual(calls,['users'])
  assert.equal(refs.activeLoad.current,false)
  assert.ok(messages.length)
})
