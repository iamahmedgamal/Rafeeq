import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import {handleCatalogImport} from '../server/_catalogImport.js'

const realFetch=globalThis.fetch
const key=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})
const root='projects/fictional/databases/(default)/documents'
const base='https://firestore.googleapis.com/v1/'+root
const call=async body=>{
  const res={code:200,status(n){this.code=n;return this},json(value){this.value=value;return this}}
  await handleCatalogImport({headers:{authorization:'Bearer sample'},body},res)
  return res
}
const row=(name,extra={})=>({name,source:'https://example.test/'+encodeURIComponent(name),verifiedAt:'2026-11-20',...extra})
const withEnv=async work=>{
  const old={FIREBASE_SERVICE_ACCOUNT:process.env.FIREBASE_SERVICE_ACCOUNT,FIREBASE_WEB_API_KEY:process.env.FIREBASE_WEB_API_KEY}
  process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:'fictional',client_email:'local@test.invalid',private_key:key})
  process.env.FIREBASE_WEB_API_KEY='synthetic'
  try{return await work()}finally{
    for(const [name,value] of Object.entries(old)){if(value===undefined)delete process.env[name];else process.env[name]=value}
    globalThis.fetch=realFetch
  }
}
const mockFetch=handlers=>{
  const calls=[]
  globalThis.fetch=async(url,init={})=>{
    const text=String(url)
    calls.push({url:text,method:init.method||'GET'})
    if(text.includes('accounts:lookup'))return Response.json({users:[{email:'iamahmedgamal.ag@gmail.com',emailVerified:true}]})
    if(text.includes('oauth2.googleapis.com'))return Response.json({access_token:'synthetic',expires_in:3600})
    if(text.endsWith(':commit'))return Response.json({writeResults:[]})
    return handlers(text,init,calls)
  }
  return calls
}

test('a preview reads its before-state in one batch request instead of one read per row',()=>withEnv(async()=>{
  const calls=mockFetch(async(text,init)=>{
    if(text.endsWith(':batchGet'))return Response.json(JSON.parse(init.body).documents.map(name=>({missing:name})))
    throw Error('Unexpected request '+text)
  })
  const res=await call({action:'catalog_preview',kind:'services',rows:[row('خدمة أ'),row('خدمة ب'),row('خدمة ج')]})
  assert.equal(res.code,200,JSON.stringify(res.value))
  assert.equal(res.value.rows.length,3)
  assert.deepEqual(res.value.rows.map(item=>item.status),['new','new','new'])
  assert.equal(calls.filter(item=>item.url.endsWith(':batchGet')).length,1,'one batch read for the whole preview')
  assert.equal(calls.filter(item=>item.url.startsWith(base+'/services/')).length,0,'no per-row document read')
}))

test('an http link the patch did not send fails only its own row and says where the field came from',()=>withEnv(async()=>{
  mockFetch(async(text,init)=>{
    if(!text.endsWith(':batchGet'))throw Error('Unexpected request '+text)
    const [name]=JSON.parse(init.body).documents
    return Response.json([{found:{name,updateTime:'2026-12-01T00:00:00Z',fields:{name:{stringValue:'تجديد رخصة القيادة الخاصة'},link:{stringValue:'http://old.example.test/license11.html'}}}}])
  })
  const res=await call({action:'catalog_preview',kind:'services',rows:[row('تجديد رخصة القيادة الخاصة',{id:'driving',fees:[{label:'رسم',price:'10'}]})]})
  assert.equal(res.code,200,'one unusable row must not fail the batch with a 503')
  const [record]=res.value.rows
  assert.equal(record.status,'invalid')
  assert.match(record.error,/driving/)
  assert.match(record.error,/التعديل السحابي المحفوظ/)
  assert.equal(res.value.batchId,'','nothing was staged')
}))

test('a Firestore 429 is retried with backoff, not at once',()=>withEnv(async()=>{
  let attempts=0
  mockFetch(async(text,init)=>{
    if(!text.endsWith(':batchGet'))throw Error('Unexpected request '+text)
    attempts+=1
    if(attempts<3)return new Response('',{status:429})
    return Response.json(JSON.parse(init.body).documents.map(name=>({missing:name})))
  })
  const started=Date.now()
  const res=await call({action:'catalog_preview',kind:'services',rows:[row('خدمة أ')]})
  assert.equal(res.code,200,JSON.stringify(res.value))
  assert.equal(attempts,3)
  assert.ok(Date.now()-started>=2000,'waited between the 429 attempts')
}))

test('a 429 that keeps refusing says the quota is the cause instead of leaving it to the tail',()=>withEnv(async()=>{
  let attempts=0
  mockFetch(async(text,init)=>{
    if(!text.endsWith(':batchGet'))throw Error('Unexpected request '+text)
    attempts+=1
    return new Response('',{status:429})
  })
  const res=await call({action:'catalog_preview',kind:'services',rows:[row('خدمة أ')]})
  assert.equal(res.code,429)
  assert.equal(attempts,3)
  assert.match(res.value.error,/الحصة/)
  assert.match(res.value.error,/429/)
}))
