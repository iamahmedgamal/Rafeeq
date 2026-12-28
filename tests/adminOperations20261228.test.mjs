import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {allowance, batchCollisions, weeklyReport, takeOpeningRead, aggregateInsights, recordProbe, pagePlan} from '../src/admin/operationsBrief.js'
import {sourceReport,linkInventory,linkChanges} from '../src/admin/sourceEvidence.js'

const now = Date.parse('2026-12-27T22:15:00Z') // already Dec 28 in Cairo
const series = () => ({prod:true, asOf:now-1000, rows: Array.from({length:8},(_,i)=>({
  date:'2026-12-'+(21+i), events:i===7?10000:i, firstOpens:1
}))})

test('week uses seven complete Cairo days, excluding the ongoing bucket',()=>{
  assert.deepEqual(weeklyReport(series(),now),{from:'2026-12-21',to:'2026-12-27',events:21,firstOpens:7,peak:'2026-12-27'})
  const zeros=series()
  zeros.rows.forEach(r=>{r.events=0;r.firstOpens=0})
  assert.equal(weeklyReport(zeros,now).peak,null)
  assert.equal(weeklyReport(zeros,now).events,0)
})
test('missing, stale, unmarked, negative and duplicate counts do not become a weekly total',()=>{
  for (const change of [s=>s.prod=false,s=>s.asOf-=86400000,s=>s.rows.pop(),s=>s.rows[0].events=-1,s=>s.rows.push(s.rows[2]),s=>s.rows.splice(1,1)]){
    const s=series(); change(s);assert.equal(weeklyReport(s,now),null)
  }
})
test('page forecasts count shared rows, separately from aggregations',()=>{
  assert.deepEqual(pagePlan(['users','users','settings','subsCount'],50,300),{rows:351,aggregations:1})
  assert.deepEqual(pagePlan(['users','profiles','settings'],50),{rows:101,aggregations:0})
  assert.equal(allowance('','100'),null)
  assert.equal(allowance('10','0'),null)
  assert.equal(allowance('0','100').status,'ok')
  assert.equal(allowance('80','100').status,'near')
  assert.equal(allowance('20','100',80).status,'risk')
  assert.deepEqual(allowance('105','100'),{status:'exhausted',remaining:0})
})
test('the initial count may be shared only once and only while current',async()=>{
  const ref={current:{at:100,request:Promise.resolve({state:'ready',value:0})}}
  assert.deepEqual(await takeOpeningRead(ref,121,60),{state:'ready',value:0})
  assert.equal(takeOpeningRead(ref,122,60),null)
  for (const at of [200,10])assert.equal(takeOpeningRead({current:{at,request:true}},100,60),null)
})
test('GTIN equivalent forms flag row numbers, no accidental grouping of missing barcodes',()=>{
  assert.deepEqual(batchCollisions([{gtin:'036000291452'},{gtin:'٠٠٠٣٦٠٠٠٢٩١٤٥٢'},{gtin:'0036000291452'},{},{}]),[[1,2,3]])
  assert.deepEqual(batchCollisions([null,{},'']),[])
})
test('probe history counts repeated failure and recovery, ignores older completions',()=>{
  const a=recordProbe({},'a',false,10)
  const b=recordProbe(a,'a',false,12)
  assert.equal(b.a.consecutive,2)
  assert.equal(recordProbe(b,'a',true,11),b)
  assert.deepEqual(recordProbe(b,'a',true,15).a,{pass:15,fail:12,consecutive:0})
})
test('price job reports preserve missing timestamps and discard server detail',()=>{
  const source={fx:{ok:true,fetchedAt:new Date(now).toISOString(),reason:'fresh'},gold:{ok:false,lastSuccessMs:now-5,retryAtMs:now+100,detail:'private diagnostic'}}
  const parsed=sourceReport(source,now)
  assert.equal(parsed.fx.success,now)
  assert.equal(parsed.gold.failure,null)
  assert.equal(parsed.gold.fallback,null)
  assert.ok(!JSON.stringify(parsed).includes('private'))
  assert.equal(sourceReport({fx:{ok:'true'}},now),null)
  assert.equal(sourceReport({fx:{ok:true,lastSuccessMs:now+1}},now),null)
  assert.equal(sourceReport({fx:{ok:true,unknown:'data'}},now),null)
  assert.equal(sourceReport({fx:{ok:true,lastSuccessMs:1,lastFailureMs:2}},now),null)
})
test('compare only safe inventory fields without queries or fragments',()=>{
  const report=linkInventory([{id:'a',sourceUrl:'https://example.org/doc?value=redacted#anchor'},{id:'b',sourceUrl:'javascript:void(0)'},{id:'new',sourceUrl:'https://example.org/x'},{id:'without'}])
  assert.deepEqual(report,{entries:{a:'https://example.org/doc',new:'https://example.org/x'},missing:1,invalid:1})
  assert.deepEqual(linkChanges({a:'https://example.org/old',other:'https://example.org/other'},report.entries),{changed:['a'],added:['new'],removed:1})
  assert.equal(linkChanges({entry:'not-a-url'},report.entries),null)
})
const fixture=()=>({
  from:'2026-12-01',to:'2026-12-27',env:'prod',
  sections:[{id:'services',opens:0,quickExits:0,misses:1},{id:'transit',opens:5,quickExits:1,misses:0}],
  cohorts:{1:{eligible:8,returned:4},7:{eligible:4,returned:1},30:{eligible:0,returned:0}},
  funnel:{registered:10,activated:8,pro:1},versions:[{version:'2.0.0',funnel:{registered:4,activated:3,pro:1}}]
})
test('aggregate insight rates use correct denominators and null for unknown',()=>{
  const model=aggregateInsights(fixture(),now)
  assert.equal(model.sections[0].exitRate,20)
  assert.equal(model.sections[1].exitRate,null)
  assert.deepEqual(model.retention.map(r=>r.percent),[50,25,null])
  assert.equal(model.overall.activation,80)
  assert.equal(model.overall.conversion,12.5)
  assert.equal(model.versions[0].conversion,33.3)
})
test('reject personal fields, raw searches, overlapping version totals, invalid cohorts and partial days',()=>{
  for(const change of [
    v=>v.uid='hidden',v=>v.env='test',v=>v.sections[0].query='raw',v=>v.cohorts[1].returned=9,
    v=>v.sections[0].id='unlisted',v=>v.sections.push(v.sections[0]),v=>v.to='2026-12-28',
    v=>v.versions[0].funnel.registered=11,v=>v.sections[0].quickExits=1,v=>v.funnel.pro=9,
    v=>v.to='2026-11-31',v=>v.versions.push(v.versions[0])
  ]){const v=fixture();change(v);assert.equal(aggregateInsights(v,now),null)}
})
test('local analysis and preview panels have no database, external requests or persistent storage',()=>{
  const get=p=>readFileSync(new URL('../src/admin/'+p,import.meta.url),'utf8')
  for(const file of ['ReviewDesk.jsx','MobileDraft.jsx','SourceWatch.jsx','sourceEvidence.js','operationsBrief.js']){
    assert.doesNotMatch(get(file),/fetch\(|firebase\/|adminApi\(|localStorage|sessionStorage|dangerouslySetInnerHTML/)
  }
  for(const file of ['AdminLiveSettings.jsx','AdminCardsStudio.jsx','AdminNotifications.jsx']) assert.match(get(file),/<MobileDraft /)
  assert.match(get('AdminOverview.jsx'),/takeOpeningRead\(openingTicket/)
  assert.match(get('AdminProducts.jsx'),/batchCollisions\(input\)/)
})
