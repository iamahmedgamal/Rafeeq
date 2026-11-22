// Local-only synthetic server for B4. Every external network request is refused or replaced.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { generateKeyPairSync } from 'node:crypto'
const project='rafeeq-22196', realFetch=globalThis.fetch, root='/tmp/dist-emu'
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:project,client_email:'local@test.invalid',private_key:privateKey.export({type:'pkcs8',format:'pem'})})
process.env.FIREBASE_WEB_API_KEY='demo'
let mode='linked',deletionMode='ready',aiMode='ready',conversationMode='ready',queries=0
const fixtures=[{localId:'linked-fixture',email:'not-for-output@example.test',providerUserInfo:[{providerId:'password'},{providerId:'google.com'},{providerId:'google.com'}],createdAt:String(Date.now()-1000),lastLoginAt:String(Date.now()-1000)},{localId:'unknown-fixture',email:'unknown@example.test',providerUserInfo:[],customAuth:true}]
globalThis.fetch=async(url,init={})=>{
 const value=String(url)
 if(value.startsWith('https://oauth2.googleapis.com/token'))return Response.json({access_token:'owner',expires_in:3600})
 if(value.startsWith('https://identitytoolkit.googleapis.com/')&&value.includes('accounts:query')){
  queries++
  if(mode==='error')return new Response('',{status:503})
  if(mode==='malformed')return Response.json({userInfo:[null]})
  return Response.json({userInfo:fixtures})
 }
 if(value.startsWith('https://identitytoolkit.googleapis.com/'))return realFetch(value.replace('https://identitytoolkit.googleapis.com','http://127.0.0.1:9099/identitytoolkit.googleapis.com'),init)
 if(value.startsWith('https://firestore.googleapis.com/')){
  if(value.includes(':runQuery') && JSON.parse(init.body).structuredQuery?.from?.[0]?.collectionId==='aiConversations') {
   if(conversationMode==='error')return new Response('',{status:503})
   if(conversationMode==='malformed')return Response.json({invalid:true})
   if(conversationMode==='zero')return Response.json([{readTime:new Date().toISOString()}])
  }
  if(value.includes(':runQuery') && JSON.parse(init.body).structuredQuery?.from?.[0]?.collectionId==='aiUsageLogs') {
   if(aiMode==='error')return new Response('',{status:503})
   if(aiMode==='malformed')return Response.json({invalid:true})
   if(aiMode==='zero')return Response.json([{readTime:new Date().toISOString()}])
  }
  if(value.includes(':runAggregationQuery')&&JSON.parse(init.body).structuredAggregationQuery?.structuredQuery?.from?.[0]?.collectionId==='accountDeletions')return deletionMode==='ready'?Response.json([{result:{aggregateFields:{n:{integerValue:'0'}}}}]):new Response('',{status:403})
  return realFetch(value.replace('https://firestore.googleapis.com','http://127.0.0.1:8085'),init)
 }
 if(value.startsWith('http://127.0.0.1:'))return realFetch(url,init)
 throw Error('External network refused in local B4 proof')
}
const {default:account}=await import('../api/account.js')
const {default:ai}=await import('../api/ai.js')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml'}
http.createServer(async(req,res)=>{
 const parsed=new URL(req.url,'http://localhost:8803')
 if(parsed.pathname==='/qa/mode'){
  if(parsed.searchParams.has('auth'))mode=parsed.searchParams.get('auth')
  if(parsed.searchParams.has('deletion'))deletionMode=parsed.searchParams.get('deletion')
  if(parsed.searchParams.has('ai'))aiMode=parsed.searchParams.get('ai')
  if(parsed.searchParams.has('conversations'))conversationMode=parsed.searchParams.get('conversations')
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({mode,deletionMode,aiMode,queries}));return
 }
 if(parsed.pathname.startsWith('/api')){
  if(req.method==='GET'||!['/api/account','/api/ai'].includes(parsed.pathname)){res.statusCode=503;res.end(JSON.stringify({error:'Synthetic unavailable source'}));return}
  let body='';for await(const chunk of req)body+=chunk
  const response={setHeader:(key,value)=>res.setHeader(key,value),getHeader:key=>res.getHeader(key),status(status){res.statusCode=status;return this},json(value){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));return this},end(){res.end();return this}}
  const handler=parsed.pathname==='/api/ai'?ai:account
  await handler({method:req.method,headers:req.headers,body:JSON.parse(body),query:Object.fromEntries(parsed.searchParams)},response);return
 }
 let file=path.join(root,decodeURIComponent(parsed.pathname));if(file.endsWith('/'))file+='index.html'
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html')
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))
}).listen(8803,()=>console.log('B4 isolated local server ready'))
