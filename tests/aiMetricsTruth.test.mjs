import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeAiWindow } from '../src/admin/aiUsageMetrics.js'
import { readAiUsageStats, AI_STATS_SAMPLE_LIMIT } from '../server/_aiStats.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'
const now=Date.parse('2026-11-22T12:00:00Z'),DAY=864e5
const row=(extra={})=>({ts:new Date(now-1000).toISOString(),...extra})
test('B4 AI server and browser summaries share a rolling seven-day window',()=>{
 const result=summarizeAiWindow([row(),row({ts:new Date(now-7*DAY).toISOString()}),row({ts:new Date(now-7*DAY-1).toISOString()}),row({ts:new Date(now+1).toISOString()}),row({ts:'bad'})],now)
 assert.equal(result.total,2);assert.equal(result.excludedRows,3);assert.equal(result.windowDays,7)
})
test('B4 missing fallback flags and explicit failures do not become Gemini successes',()=>{
 const result=summarizeAiWindow([row({ok:true,fallbackUsed:false}),row({ok:false,fallbackUsed:false}),row({ok:true}),row({fallbackUsed:true,reason:'no_key'})],now)
 assert.equal(result.geminiCount,1);assert.equal(result.fallback,1);assert.equal(result.errors,1);assert.equal(result.unknownOutcome,1)
 assert.equal(result.ok,undefined);assert.equal(result.metricVersion,2)
})
test('B4 AI latency denominator ignores missing values while preserving valid zero',()=>{
 const result=summarizeAiWindow([row({latencyMs:100}),row({latencyMs:200}),row(),row({latencyMs:-1}),row({latencyMs:0})],now)
 assert.equal(result.avgMs,100);assert.equal(result.latencySamples,3)
 assert.equal(summarizeAiWindow([],now).avgMs,null);assert.equal(summarizeAiWindow(null,now),null)
})
test('B4 AI source failure cannot masquerade as confirmed zero requests',async()=>{
 await assert.rejects(readAiUsageStats('local',{},now,async()=>new Response('',{status:403})),/403/)
 for(const payload of [{},[null],[{error:{status:'denied'}}],[{document:{}}]])await assert.rejects(readAiUsageStats('local',{},now,async()=>Response.json(payload)),/Invalid/)
})
test('B4 AI query has an upper time bound, newest-first cap and an honest zero schema',async()=>{
 const result=await readAiUsageStats('local',{},now,async(_url,init)=>{
 const query=JSON.parse(init.body).structuredQuery
 assert.equal(query.limit,AI_STATS_SAMPLE_LIMIT);assert.equal(query.orderBy[0].direction,'DESCENDING')
 assert.equal(query.where.compositeFilter.filters[1].fieldFilter.op,'LESS_THAN_OR_EQUAL')
 return Response.json([{readTime:new Date(now).toISOString()}])
 })
 assert.equal(result.total,0);assert.equal(result.successCount,0);assert.equal(result.ok,undefined);assert.equal(result.partial,false)
 assert.equal(result.source,'server-iso-logs')
})
test('B4 full-cap AI response is explicitly a sample and reason keys cannot pollute prototypes',async()=>{
 const document={fields:toFsDoc(row({fallbackUsed:true,reason:'__proto__'}))}
 const result=await readAiUsageStats('local',{},now,async()=>Response.json(Array.from({length:AI_STATS_SAMPLE_LIMIT},()=>({document}))))
 assert.equal(result.total,AI_STATS_SAMPLE_LIMIT);assert.equal(result.partial,true)
 assert.equal(Object.getPrototypeOf(result.reasons),Object.prototype);assert.equal(result.reasons.__proto__,AI_STATS_SAMPLE_LIMIT)
})

test('the assistant card cannot pay for thousands of documents on one open', () => {
  // 2000 rows per open was the third biggest line in the daily read bill. The card answers "is the assistant healthy
  // today", and a smaller recent sample answers it just as well, saying `partial` when it does not cover the window.
  assert.ok(AI_STATS_SAMPLE_LIMIT <= 500, `sample limit is ${AI_STATS_SAMPLE_LIMIT}, expected 500 or fewer`)
  assert.ok(AI_STATS_SAMPLE_LIMIT >= 100, 'too small a sample makes the medians noise')
})
