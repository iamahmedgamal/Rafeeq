import test from 'node:test'
import assert from 'node:assert/strict'
import { createAppContentClient } from '../src/utils/appContentClient.js'
test('content client deadline covers an unresolved identity token and prevents a late write',async()=>{
 let resolve,calls=0
 const client=createAppContentClient({getToken:()=>new Promise(r=>{resolve=r}),fetcher:async()=>{calls++;return Response.json({ok:true})}})
 const result=await client('save',{},20)
 assert.equal(result.ok,false);assert.equal(result.code,'deadline-exceeded');assert.equal(calls,0)
 resolve('synthetic');await new Promise(r=>setTimeout(r,20));assert.equal(calls,0)
})
test('content client preserves server conflicts and never interprets malformed success as saved',async()=>{
 const conflict=createAppContentClient({getToken:async()=>'',fetcher:async()=>Response.json({error:'Synthetic conflict'},{status:409})})
 assert.equal((await conflict('save')).status,409)
 const malformed=createAppContentClient({getToken:async()=>'',fetcher:async()=>Response.json({})})
 assert.equal((await malformed('save')).ok,false)
})
test('content client pins the authorized route and action instead of accepting body overrides',async()=>{
 let sent
 const client=createAppContentClient({getToken:async()=>'synthetic',fetcher:async(url,init)=>{sent=JSON.parse(init.body);assert.equal(init.headers.Authorization,'Bearer synthetic');return Response.json({ok:true,protocolVersion:1,revision:null,version:'',value:{schemaVersion:1,items:[]}})}})
 assert.equal((await client('read',{action:'other',kind:'other',operation:'other'})).ok,true)
 assert.equal(sent.action,'publish_settings');assert.equal(sent.kind,'appContent');assert.equal(sent.operation,'read')
})
const stamp='2026-11-22T16:20:00.000Z',empty={schemaVersion:1,items:[]}
const clientFor=body=>createAppContentClient({getToken:async()=>'',fetcher:async()=>Response.json(body)})
test('content client validates the exact head protocol, revision and canonical content',async()=>{
 const head={ok:true,protocolVersion:1,revision:null,version:'',value:empty}
 assert.equal((await clientFor(head)('read')).ok,true)
 for(const patch of [{protocolVersion:0},{revision:{}},{revision:'invalid'},{version:null},{value:{schemaVersion:1,items:[{invalid:true}]}}])assert.equal((await clientFor({...head,...patch})('read')).ok,false)
 const missing={...head};delete missing.revision;assert.equal((await clientFor(missing)('read')).ok,false)
})
test('content client rejects malformed, duplicate or oversized history metadata',async()=>{
 const row={id:'local-one',publishedAt:stamp,itemCount:1,source:'save'},history={ok:true,rows:[row],limit:20}
 assert.equal((await clientFor(history)('history')).ok,true)
 for(const rows of [[null],[{...row,publishedAt:{bad:true}}],[{...row,itemCount:501}],[{...row,source:'unknown'}],[row,row],Array.from({length:21},(_,i)=>({...row,id:'v'+i}))])assert.equal((await clientFor({...history,rows})('history')).ok,false)
 assert.equal((await clientFor({...history,limit:100})('history')).ok,false)
})
test('content client binds previews to the selected version and requires a saved version acknowledgement',async()=>{
 const preview={ok:true,version:'local-one',publishedAt:stamp,value:empty}
 assert.equal((await clientFor(preview)('preview',{version:'local-one'})).ok,true)
 assert.equal((await clientFor(preview)('preview',{version:'local-two'})).ok,false)
 for(const operation of ['save','restore']){
  assert.equal((await clientFor({ok:true,version:'local-one'})(operation)).ok,true)
  for(const version of [undefined,'','../other',{},123])assert.equal((await clientFor({ok:true,version})(operation)).ok,false)
 }
})
test('content client rejects unknown operations before identity or network access',async()=>{
 let called=false
 const client=createAppContentClient({getToken:async()=>{called=true},fetcher:async()=>{called=true}})
 assert.equal((await client('other')).code,'invalid-argument');assert.equal(called,false)
})
test('content history validates continuation cursor and preserves old-server compatibility',async()=>{
 const row={id:'local-one',publishedAt:stamp,itemCount:1,source:'save'},history={ok:true,rows:[row],limit:20,more:true,cursor:{id:row.id,publishedAt:stamp}}
 assert.equal((await clientFor(history)('history')).ok,true)
 for(const patch of [{more:'true'},{cursor:{id:'other',publishedAt:stamp}},{cursor:{id:row.id,publishedAt:'invalid'}},{cursor:null},{rows:[]}])assert.equal((await clientFor({...history,...patch})('history')).ok,false)
 assert.equal((await clientFor({ok:true,rows:[],limit:20,more:false,cursor:null})('history')).ok,true)
})
