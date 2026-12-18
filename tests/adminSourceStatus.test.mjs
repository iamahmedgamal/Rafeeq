import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { pendingAdminSources, readAdminSource, sourceFailure, sourceHasData, sourceMessage } from '../src/admin/sourceStatus.js'

test('dashboard distinguishes verified zero, empty data, and inaccessible sources', async () => {
  assert.deepEqual(await readAdminSource(() => 0), { state: 'ready', value: 0 })
  assert.deepEqual(await readAdminSource(() => []), { state: 'empty', value: [] })
  assert.deepEqual(await readAdminSource(null), { state: 'forbidden', value: null })
  assert.equal(sourceHasData('empty'), true)
  assert.equal(sourceHasData('offline'), false)
})

test('dashboard reads are isolated and distinguish failures without displaying provider details', async () => {
  const separate = await Promise.all([
    readAdminSource(() => Promise.reject({ code: 'firestore/permission-denied', message: 'internal' })),
    readAdminSource(() => Promise.reject({ code: 'failed-precondition' })),
    readAdminSource(() => Promise.reject({ code: 'unavailable' })),
    readAdminSource(() => Promise.reject({ status: 500 })),
    readAdminSource(() => new Promise(() => {}), 10),
    readAdminSource(() => [{ id: 'demo' }])
  ])
  assert.deepEqual(separate.map(result => result.state), ['forbidden', 'configuration', 'offline', 'error', 'timeout', 'ready'])
  assert.ok(separate.slice(0, 5).every(entry => entry.value === null && !sourceMessage(entry.state).includes('internal')))
  assert.equal(sourceFailure({ status: 404 }), 'unavailable')
})

test('refresh invalidates batch metric readiness and counts without inventing zero',()=>{
  const prior={usersLoaded:true,paymentsLoaded:true,profilesLoaded:true,st:{events:10,installs:3,usersTotal:4},tokensCount:8}
  const next=pendingAdminSources(prior,{users:()=>{},payments:()=>{},profiles:()=>{},tokens:null,eventsTotal:()=>{},installs:()=>{},usersTotal:()=>{}})
  assert.equal(next.usersLoaded,false);assert.equal(next.paymentsLoaded,false);assert.equal(next.profilesLoaded,false)
  assert.deepEqual(next.st,{events:null,installs:null,usersTotal:null});assert.equal(next.tokensCount,null)
  assert.deepEqual(next.sources,{users:'loading',payments:'loading',profiles:'loading',tokens:'forbidden',eventsTotal:'loading',installs:'loading',usersTotal:'loading'})
})

test('refresh preserves cached records, independent realtime streams and the original state',()=>{
  const rows=Object.freeze([{id:'cached'}]),st=Object.freeze({events:1,installs:0,usersTotal:1,unrelated:7})
  const prior=Object.freeze({users:rows,cProfs:rows,payReqs:rows,tickets:rows,ticketsLoaded:true,onlineCount:2,st,usersLoaded:true})
  const next=pendingAdminSources(prior,{users:()=>{}})
  for(const key of ['users','cProfs','payReqs','tickets'])assert.equal(next[key],rows)
  assert.equal(next.onlineCount,2);assert.equal(next.ticketsLoaded,true);assert.equal(next.st.unrelated,7)
  assert.equal(prior.usersLoaded,true);assert.equal(prior.st.events,1);assert.notEqual(next,prior);assert.notEqual(next.st,st)
})

test('the actual batch loader invalidates AI and batch source readiness before awaiting reads',()=>{
  const src=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8'),start=src.indexOf('const loadStatic=async'),end=src.indexOf('const result=Object.fromEntries',start),prefix=src.slice(start,end)
  assert.ok(prefix.includes('setAiStats(summarizeAiUsage(null))'))
  assert.ok(prefix.includes('dataSnapshot.current=pendingAdminSources(dataSnapshot.current,sources)'))
  assert.ok(src.includes('const pendingPays=d.paymentsLoaded?paymentSummary.pendingCount:null'))
  assert.ok(!prefix.includes('if(reconnect===true)'))
  assert.ok(!prefix.includes('await disableNetwork(db);await enableNetwork(db)'))
  assert.ok(src.includes("sourceBusy={staticLoading} onRefresh={sources=>loadStatic(false,sources)}"))
})

test('Users exposes its guarded shared refresh action after successful loading too',()=>{
  const src=fs.readFileSync(new URL('../src/admin/AdminUsers.jsx',import.meta.url),'utf8')
  assert.ok(src.includes('actions={<><Button onClick={reload} disabled={loading}>'))
  assert.ok(src.indexOf('if (!d.usersLoaded)')<src.indexOf('actions={<><Button'))
  const parent=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
  assert.ok(parent.includes("loading={staticLoading} reload={reloadUsers}"),'the users refresh goes through reloadUsers, which marks the records unread before re-reading them')
  assert.ok(parent.includes("dataSnapshot.current={...dataSnapshot.current,recordUids:[],recordsError:''}"),'a refresh must not keep the previous answer for a uid')
})

test('Users Pro filtering and export require the matching profile source, not only user rows',()=>{
  const src=fs.readFileSync(new URL('../src/admin/AdminUsers.jsx',import.meta.url),'utf8')
  // Pro is derived from the subscription now, so the filter needs the subscription source, not the profile source.
  assert.ok(src.includes('const unreadRecords = rows.filter(r => !r.recordsRead).length'))
  assert.ok(src.includes("const proFilterUnavailable = seg === 'pro' && unreadRecords > 0"),'the Pro filter is unavailable while any shown row still has an unread record, not merely when a page source failed')
  // 18 Dec: the export became a menu item in Muse's v3, so the gate is matched by what it guarantees: the export is
  // blocked with a sentence while the Pro filter is unreliable.
  assert.ok(src.includes('exportCsv'), 'the export still exists')
  assert.ok(/proFilterUnavailable\s*\?\s*at\('ملفات المجتمع/.test(src), 'the export is blocked with a sentence while the Pro filter is unreliable')
  assert.ok(src.includes('{proFilterUnavailable ? <p role="alert"'))
  assert.ok(src.includes(": <DataTable lang={lang} label={at('جدول المستخدمين')}"))
})


test('quota rejection stays unavailable and never becomes confirmed empty',async()=>{
 for(const error of [{code:'resource-exhausted'},{code:'firestore/resource-exhausted'},{code:'RESOURCE_EXHAUSTED'},{status:429}]){
  assert.equal(sourceFailure(error),'quota')
  const result=await readAdminSource(()=>Promise.reject(error))
  assert.deepEqual(result,{state:'quota',value:null})
  assert.equal(sourceHasData(result.state),false)
 }
 assert.match(sourceMessage('quota'),/حد الاستخدام/)
})

test('a missing Firestore index reads as setup in progress, not as a failure', async () => {
  const { sourceFailure, sourceMessage } = await import('../src/admin/sourceStatus.js')
  const missingIndex = { code: 'failed-precondition', message: 'The query requires an index. You can create it here: https://console.firebase.google.com/project/x/firestore/indexes' }
  assert.equal(sourceFailure(missingIndex), 'provisioning')
  assert.equal(sourceMessage('provisioning'), 'جاري التجهيز')
  assert.equal(sourceFailure({ code: 'failed-precondition', message: 'other precondition' }), 'configuration')
})
