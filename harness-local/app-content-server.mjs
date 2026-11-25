// Isolated synthetic app-content QA. External services are replaced or refused.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { generateKeyPairSync } from 'node:crypto'
const project='rafeeq-22196',realFetch=globalThis.fetch,root=process.env.RAFEEQ_QA_DIST||'/tmp/rafeeq-b2-dist'
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:project,client_email:'local@test.invalid',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})})
process.env.FIREBASE_WEB_API_KEY='demo'
let currentFailure=false,historyFailure=false,commitFailure=false,apiHistoryFailure=false
let pauseCommit=false
let commits=0
const pending=[]
globalThis.fetch=async(url,init={})=>{
 const value=String(url)
 if(value.startsWith('https://oauth2.googleapis.com/'))return Response.json({access_token:'owner',expires_in:3600})
 if(value.startsWith('https://identitytoolkit.googleapis.com/'))return realFetch(value.replace('https://identitytoolkit.googleapis.com','http://127.0.0.1:9099/identitytoolkit.googleapis.com'),init)
 if(value.startsWith('https://firestore.googleapis.com/')){
  if(/\/settings\/(?:appContent|siteContent)$/.test(value)&&currentFailure)return new Response('',{status:503})
  if(/\/settings\/(?:appContent|siteContent|liveControl|entitlements):runQuery$/.test(value)&&historyFailure)return new Response('',{status:503})
  if(value.endsWith(':commit')&&JSON.parse(init.body).writes?.some(write=>/\/settings\/(?:appContent|siteContent|cardTemplates|profileAssets|liveControl|entitlements)$/.test(write.update?.name||''))){
   commits++
   if(commitFailure)return Response.json({error:{status:'UNAVAILABLE'}},{status:503})
   if(pauseCommit)await new Promise(resolve=>pending.push(resolve))
  }
  return realFetch(value.replace('https://firestore.googleapis.com','http://127.0.0.1:8085'),init)
 }
 if(process.env.RAFEEQ_QA_GOLD==='1'&&value.startsWith('https://fcm.googleapis.com/'))return Response.json({name:'synthetic-accepted'})
 if(process.env.RAFEEQ_QA_GOLD==='1'&&value.startsWith('https://getdaleelak.com/api/v1/feed.json')){const t=new Date().toISOString();return Response.json({schemaVersion:1,generatedAt:t,assets:['gold-24k','gold-21k','gold-18k','gold-pound'].map((slug,i)=>({slug,category:'metals',kind:'metal',market:'competitive',unit:i===3?'EGP':'EGP/g',observedAt:t,freshness:{state:'fresh',stale:false},sellers:[{seller:'iSagha',buy:100+i,sell:105+i}]}))})}
 if(value.startsWith('http://127.0.0.1:'))return realFetch(url,init)
 throw Error('External network refused for app-content QA')
}
const {default:notify}=await import('../api/notify.js')
const {default:ip}=await import('../api/ip.js')
const {default:account}=await import('../api/account.js')
const {default:transit}=await import('../api/transit.js')
const {default:promo}=await import('../api/promo.js')
const {default:community}=await import('../api/community.js')
const {default:automation}=await import('../api/automation.js')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'}
http.createServer(async(req,res)=>{
 const parsed=new URL(req.url,'http://localhost:8803')
 if(parsed.pathname==='/qa/rules'){
  const denied=parsed.searchParams.get('deny')==='yes',content=denied?`rules_version = '2'; service cloud.firestore { match /databases/{database}/documents {match /{document=**} {allow read, write: if false;}}}`:fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')
  const result=await realFetch('http://127.0.0.1:8085/emulator/v1/projects/rafeeq-22196:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}})})
  res.statusCode=result.ok?200:500;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:result.ok,denied}));return
 }
 if(parsed.pathname==='/qa/mode'){
  for(const [key,set] of [['current',value=>currentFailure=value],['history',value=>historyFailure=value],['commit',value=>commitFailure=value],['apiHistory',value=>apiHistoryFailure=value],['pause',value=>pauseCommit=value]])if(parsed.searchParams.has(key))set(parsed.searchParams.get(key)==='error')
  if(!pauseCommit)pending.splice(0).forEach(resolve=>resolve())
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({currentFailure,historyFailure,commitFailure,pauseCommit,commits}));return
 }
 if(process.env.RAFEEQ_QA_GOLD==='1'&&['/api/ip','/api/notify'].includes(parsed.pathname)){
 const response={setHeader:(key,value)=>res.setHeader(key,value),status(code){res.statusCode=code;return this},json(value){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));return this},end(){res.end();return this}}
 let body='';for await(const chunk of req)body+=chunk
 await (parsed.pathname==='/api/ip'?ip:notify)({method:req.method,headers:req.headers,query:Object.fromEntries(parsed.searchParams),body:body?JSON.parse(body):{}},response);return
 }
 if(parsed.pathname.startsWith('/api/')){
  if(req.method!=='POST'||!['/api/account','/api/transit','/api/automation','/api/promo','/api/community'].includes(parsed.pathname)){res.statusCode=503;res.end(JSON.stringify({error:'Synthetic unavailable service'}));return}
  let body='';for await(const chunk of req)body+=chunk
  const response={setHeader:(key,value)=>res.setHeader(key,value),getHeader:key=>res.getHeader(key),status(code){res.statusCode=code;return this},json(value){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));return this},end(){res.end();return this}}
  const payload=JSON.parse(body)
  if(apiHistoryFailure&&payload.operation==='history'){response.status(200).json({ok:true,rows:[{id:'malformed',publishedAt:{invalid:true},itemCount:'bad',source:'save'}],limit:20});return}
  await (parsed.pathname==='/api/community'?community:parsed.pathname==='/api/promo'?promo:parsed.pathname==='/api/transit'?transit:parsed.pathname==='/api/automation'?automation:account)({method:req.method,headers:req.headers,body:payload},response);return
 }
 let file=path.join(root,decodeURIComponent(parsed.pathname));if(file.endsWith('/'))file+='index.html'
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html')
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))
}).listen(8803,()=>console.log('Isolated app-content QA server ready'))
