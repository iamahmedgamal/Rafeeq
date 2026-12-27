import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { versionSplit, UNKNOWN_VERSION_LABEL } from '../src/admin/versionSplit.js'
import { mayReadTab, replaceRecordChunk } from '../src/admin/readBudget.js'
import { summarySeriesInfo } from '../src/admin/chartSeries.js'
const read = p => readFileSync(new URL('../src/'+p,import.meta.url),'utf8')

test('both automatic read paths wait until the expensive tab opens', () => {
  const gated = new Set(['users','ai','referrals','releases'])
  for (const key of gated) {
    assert.equal(mayReadTab(key,gated,new Set()),false)
    assert.equal(mayReadTab(key,gated,new Set([key])),true)
  }
  assert.ok(mayReadTab('home',gated,new Set()))
  assert.match(read('Admin.jsx'),/if\(!role\|\|!tabReady\)return\s+loadStatic/)
  assert.match(read('Admin.jsx'),/if\(!tabReady\|\|recordBusy.current/)
})
test('refresh drops removed subscriptions and uses the authoritative id', () => {
  const old = [{uid:'keep'},{uid:'removed'},{uid:'updated'}]
  const doc = {id:'updated',data:()=>({uid:'wrong',tier:'new'})}
  assert.deepEqual(replaceRecordChunk(old,['removed','updated'],[doc]),[old[0],{uid:'updated',tier:'new'}])
  assert.deepEqual(replaceRecordChunk(old,['removed'],[]),[old[0],old[2]])
  assert.match(read('admin/AdminUsers.jsx'),/new Set\(canReadSubscriptions \? d.recordUids/)
  assert.match(read('admin/AdminUsers.jsx'),/computeSubscriptionStatus\(recordsRead.has\(u.uid\) \? subs.get\(u.uid\) : null\)/)
})
test('top N does not alter population, unpublished versions, or discrepancies', () => {
  const versions = [10,9,8,7,6,5,1].map((n,i)=>({v:'2.'+i,n}))
  const tags = versions.slice(0,6).map(r=>r.v)
  for (const n of [1,3,6,9]) {
    const r = versionSplit({versions,withVer:42},n,tags,'2.5')
    assert.equal(r.denom,46)
    assert.equal(r.gap,4)
    assert.equal(r.unknown,1)
    assert.equal(r.older,40)
    assert.equal(r.items.find(i=>i.label===UNKNOWN_VERSION_LABEL).value,1)
    assert.equal(r.items.reduce((s,i)=>s+i.value,0),46)
  }
  assert.equal(versionSplit({versions,withVer:51},3,tags,'2.5').unclassified,5)
  assert.equal(versionSplit({versions},3,tags,'2.5').denom,46)
})
test('fresh summary updates charts even without local storage', () => {
  assert.equal(summarySeriesInfo(null),null)
  assert.equal(summarySeriesInfo({seriesUnreadable:true}).unreadable,true)
  const rows=[{events:4}]
  assert.deepEqual(summarySeriesInfo({series:rows,seriesEnv:'prod',asOf:42}),{rows,prod:true,asOf:42})
  const src = read('admin/AdminOverview.jsx')
  assert.match(src,/summarySeriesInfo\(summary\), \[summary\]/)
  assert.match(src,/PROVIDER_LABELS.password, value: summary.usersPassword/)
  assert.ok(src.includes("Number.isFinite(uc?.all)?fmtNum(uc.all):Number.isFinite(total)"))
})
