import test from 'node:test'
import assert from 'node:assert/strict'
import {probePublicSources,SOURCE_HEALTH_TARGETS} from '../server/_sourceHealth.js'
const text='Official public source content. '.repeat(15)
test('source health only probes three fixed public targets with bounded no-auth reader, no content leakage',async()=>{
 const calls=[];const r=await probePublicSources({now:()=> 'synthetic-time',reader:async(url,options)=>{calls.push([url,options]);return {url,text:'<html>'+text+'<script>private test content</script></html>'}}})
 assert.deepEqual(calls.map(x=>x[0]),SOURCE_HEALTH_TARGETS.map(x=>x.url));assert.ok(calls.every(x=>x[1].timeoutMs===6000));assert.equal(r.results.length,3);assert.equal(r.summary.reachable,3);assert.ok(r.results.every(x=>x.status==='reachable'));assert.doesNotMatch(JSON.stringify(r),/Official public source content|private test content/)
})
test('challenge, crossdomain redirect, short response and unreadable source never become healthy',async()=>{
 const cases=[{text:'Just a moment, checking your browser. '+text,status:'challenge'},{text:'<script>'+text+'</script>',status:'unverified_content'},{text,url:'https://another.example.test/',status:'redirect_review'},{text:'404 Not Found '+text,status:'challenge'}]
 for(const item of cases){const r=await probePublicSources({reader:async url=>({url,...item})});assert.ok(r.results.every(x=>x.status===item.status));assert.equal(r.summary.reachable,0)}
 const failed=await probePublicSources({reader:async()=>{throw Error('private source detail')}});assert.ok(failed.results.every(x=>x.status==='unavailable'));assert.doesNotMatch(JSON.stringify(failed),/private source detail/)
})

test('public source probe is manual only and unauthenticated callers cannot trigger network',async()=>{
 const {default:handler}=await import('../api/automation.js');// 24 Dec 2026: this endpoint compares through secretMatches now, which refuses a secret below the 24-character
// floor every cron endpoint shares. A synthetic secret shorter than that is not a valid cron secret any more.
 const old=process.env.CRON_SECRET;process.env.CRON_SECRET='synthetic-probe-cron-secret-32ch'
 const result=()=>({code:0,setHeader(){},status(n){this.code=n;return this},json(v){this.body=v;return this},end(){}})
 try{for(const headers of [{authorization:'Bearer synthetic-probe-cron-secret-32ch'},{}]){const r=result();await handler({method:'POST',headers,body:{action:'run_job',jobId:'source_health'}},r);assert.equal(r.code,headers.authorization?403:401)}}finally{if(old===undefined)delete process.env.CRON_SECRET;else process.env.CRON_SECRET=old}
})
