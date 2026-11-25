import test from 'node:test'
import assert from 'node:assert/strict'
import {readReportSweep,REPORT_COLLECTIONS} from '../src/admin/reportSweep.js'
const prefix='projects/rafeeq-22196/databases/(default)/documents/',make=(c,n)=>({name:prefix+c+'/'+String(n).padStart(4,'0'),fields:{text:{stringValue:'Synthetic'}}})
const run=(extra={})=>readReportSweep({project:'rafeeq-22196',request:async()=>({status:200,body:[]}),...extra})
test('isolated sweep enforces six requests and150results, no offsets retries or listeners',async()=>{
 const calls=[];const out=await run({request:async x=>{calls.push(x);const q=x.body.structuredQuery,start=q.startAt?Number(q.startAt.values[0].referenceValue.split('/').at(-1))+1:0;assert.equal(x.method,'POST');assert.equal(x.retry,0);assert.equal(q.orderBy.length,1);assert.equal(q.orderBy[0].field.fieldPath,'__name__');assert.equal(q.offset,undefined);return{status:200,body:Array.from({length:25},(_,i)=>({document:make(x.collection,start+i)}))}}})
 assert.equal(out.requests,6);assert.equal(out.results,150);assert.equal(out.complete,false);assert.equal(out.billingCapVerified,false);assert.deepEqual(calls.map(x=>x.collection),REPORT_COLLECTIONS.flatMap(x=>[x,x]))
})
test('stop first429ortransportfailure and preserve prior cursor without retry',async()=>{
 let calls=0;const out=await run({request:async()=>{calls++;return{status:429,body:{}}}});assert.equal(calls,1);assert.equal(out.stop,'quota');assert.equal(out.complete,false)
 const failure=await run({request:async()=>{throw Error('Synthetic')}});assert.equal(failure.requests,1);assert.equal(failure.stop,'transport-error')
})
test('partial progress resumes explicit collection cursor and preserves undated rows without claiming new-change completeness',async()=>{
 const cursor=make('tickets',30).name;let observed
 const out=await run({checkpoints:{tickets:{cursor}},request:async x=>{observed??=x;return{status:200,body:x.collection==='tickets'?[{document:make('tickets',31)}]:[]}}})
 assert.equal(observed.body.structuredQuery.startAt.values[0].referenceValue,cursor);assert.equal(out.collections.tickets.cursor,make('tickets',31).name);assert.equal(out.results,1);assert.equal(out.sweepEnded,true);assert.equal(out.complete,false)
})
test('empty from-start sweep is bounded but not a statement that reports are resolved',async()=>{const out=await run();assert.equal(out.requests,3);assert.equal(out.complete,true);assert.match(out.caveat,/not no outstanding reports/)})
test('malformed scope cross-collection cursor and oversized responses fail closed',async()=>{
 await assert.rejects(()=>run({maxRequests:7}));await assert.rejects(()=>run({project:'other'}));await assert.rejects(()=>run({checkpoints:{tickets:{cursor:make('userReports',0).name}}}))
 const out=await run({request:async x=>({status:200,body:Array.from({length:26},(_,i)=>({document:make(x.collection,i)}))})});assert.equal(out.stop,'server-exceeded-result-cap');assert.equal(out.requests,1);assert.equal(out.results,0)
})

test('incomplete server response cannot be called an empty completed sweep',async()=>{const out=await run({request:async()=>({status:200,body:[{skippedResults:25}]})});assert.equal(out.stop,'incomplete-server-response');assert.equal(out.complete,false);assert.equal(out.results,0)})
