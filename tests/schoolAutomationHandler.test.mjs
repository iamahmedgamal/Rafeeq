import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import handler from '../api/automation.js'
const originalFetch=globalThis.fetch
const sa=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})
const fsValue=v=>typeof v==='string'?{stringValue:v}:{booleanValue:v}
const document=(id,fields)=>({name:'projects/fictional/databases/(default)/documents/'+id,fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,fsValue(v)]))})
const call=async(headers={authorization:'Bearer sample'})=>{const res={code:200,status(n){this.code=n;return this},json(value){this.value=value;return this},setHeader(){},end(){}};await handler({method:'POST',headers,body:{action:'run_job',jobId:'school_sync'}},res);return res}
test('actual handler enforces school permission, manual-only scope, bounded comparison and redacted history',async()=>{
 const old=process.env.FIREBASE_SERVICE_ACCOUNT,oldCron=process.env.CRON_SECRET
 process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:'fictional',client_email:'local@test.invalid',private_key:sa});// A realistic secret: the server refuses any secret under 24 characters outright, so a short fixture secret made the
 // handler treat the cron caller as a person and the manual-only rule was never exercised (23 Dec 2026).
 const CRON='synthetic-cron-0123456789abcdef'
 process.env.CRON_SECRET=CRON
 let permission=false,unavailable=false;const calls=[]
 globalThis.fetch=async(url,init={})=>{
  calls.push({url:String(url),...init})
  if(String(url).includes('accounts:lookup'))return Response.json({users:[{email:'staff@example.test',emailVerified:true}]})
  if(String(url).includes('/admins/'))return Response.json({fields:{role:{stringValue:'editor'},perms:{mapValue:{fields:{catalog:{booleanValue:permission},services:{booleanValue:false}}}}}})
  if(String(url).includes('oauth2.googleapis.com'))return Response.json({access_token:'synthetic',expires_in:3600})
  if(String(url).endsWith('/schoolsCatalog/egyptschools_info'))return Response.json({fields:{items:{arrayValue:{values:[{mapValue:{fields:{id:{stringValue:'fixture'},name:{stringValue:'Fictional new name'}}}}]}},syncedAt:{stringValue:'2026-11-20T00:00:00Z'}}})
  if(String(url).endsWith(':runQuery')){
   const q=JSON.parse(init.body).structuredQuery;assert.equal(q.limit,80);assert.equal(q.orderBy.length,1)
   if(unavailable)return new Response('',{status:503})
   return Response.json([{document:document(q.from[0].collectionId+'/fixture',{name:'Fictional previous name'})}])
  }
  if(String(url).endsWith('/automationRuns')){assert.ok(!init.body.includes('Fictional new name'));assert.ok(!init.body.includes('candidates'));return Response.json({name:'fictional-run'})}
  throw Error('Unexpected request')
 }
 try{
  assert.equal((await call()).code,403);assert.equal(calls.some(c=>c.url.endsWith(':runQuery')),false)
  permission=true;const response=await call();assert.equal(response.code,200);assert.equal(response.value.report.status,'success');assert.equal(response.value.report.candidates[0].schoolId,'fixture');assert.equal(response.value.logged,true)
  assert.equal(calls.filter(c=>c.method==='POST'&&!c.url.includes('accounts:lookup')&&!c.url.includes('oauth2.googleapis.com')&&!c.url.endsWith(':runQuery')&&!c.url.endsWith('/automationRuns')).length,0)
  const before=calls.length;assert.equal((await call({authorization:'Bearer '+CRON})).code,403,'a cron caller may not run a manual-only job');assert.equal(calls.length,before)
  unavailable=true;assert.equal((await call()).value.report.status,'unavailable')
 }finally{globalThis.fetch=originalFetch;if(old===undefined)delete process.env.FIREBASE_SERVICE_ACCOUNT;else process.env.FIREBASE_SERVICE_ACCOUNT=old;if(oldCron===undefined)delete process.env.CRON_SECRET;else process.env.CRON_SECRET=oldCron}
})
