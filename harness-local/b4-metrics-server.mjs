// Isolated component QA: all services and writes stay on loopback.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root='/tmp/rafeeq-b4-dist'
let manifest='ready',published='ready',notifyCount=0
const release={version:'4.4.4',build:444,apkUrl:'https://example.test/qa.apk',notes:['ملاحظة اختبار محلي'],packageName:'eg.rafeeq.app',publishedAt:'2026-11-22T10:00:00Z',workflowRunId:'444'}
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'}
http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1:8803')
 const json=(value,status=200)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 if(u.pathname==='/qa/mode'){manifest=u.searchParams.get('manifest')||manifest;published=u.searchParams.get('published')||published;return json({manifest,published,notifyCount})}
 if(u.pathname==='/qa/realtime-update'&&process.env.RAFEEQ_QA_REALTIME==='1'){
  const origin='http://127.0.0.1:8085/v1/projects/rafeeq-22196/databases/(default)/documents/'
  for(const [target,fields] of [['presence/qa-presence-new',{tab:{stringValue:'local-reconnect-proof'},ts:{timestampValue:new Date().toISOString()}}],['tickets/qa-ticket?updateMask.fieldPaths=status',{status:{stringValue:'answered'}}]]){
   const response=await fetch(origin+target,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({fields})})
   if(!response.ok)return json({error:'Local realtime fixture update failed'},500)
  }
  return json({updated:true,loopbackOnly:true})
 }
 if(u.pathname==='/qa/profile-source'&&process.env.RAFEEQ_QA_PROFILE_FAILURE==='1'){
  const original=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')
  const denied=u.searchParams.get('mode')==='denied'
  const content=denied?original.replace(/(match \/communityProfiles\/\{uid\} \{\s*allow read: if )true;/,'$1false;'):original
  if(denied&&content===original)return json({error:'Synthetic rule target missing'},500)
  const response=await fetch('http://127.0.0.1:8085/emulator/v1/projects/rafeeq-22196:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}})})
  if(!response.ok)return json({error:'Local profile-source switch failed'},500)
  if(u.searchParams.get('mode')==='empty'){
   const cleared=await fetch('http://127.0.0.1:8085/v1/projects/rafeeq-22196/databases/(default)/documents/communityProfiles/qa-google',{method:'DELETE',headers:{Authorization:'Bearer owner'}})
   if(!cleared.ok)return json({error:'Local empty-profile fixture failed'},500)
  }
  return json({updated:true,profileSource:denied?'denied':u.searchParams.get('mode')==='empty'?'empty':'ready',loopbackOnly:true})
 }
 if(u.pathname==='/version.json')return json(manifest==='ready'?release:manifest==='insecure'?{...release,apkUrl:'http://example.test/qa.apk'}:{version:'bad',notes:{}},manifest==='error'?503:200)
 if(u.pathname==='/api/account')return json(published==='ready'?release:{...release,packageName:'wrong.package',apkUrl:'javascript:alert(1)'})
 if(u.pathname==='/api/notify'&&req.method==='POST'){for await(const chunk of req){}notifyCount++;return json({sent:2,total:3})}
 if(u.pathname.startsWith('/api/'))return json({error:'Isolated unavailable source'},503)
 let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(u.pathname.endsWith('/'))file=path.join(file,'index.html')
 if(!file.startsWith(root+'/')||!fs.existsSync(file)||fs.statSync(file).isDirectory())return json({error:'Not found'},404)
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))
}).listen(8803,'127.0.0.1',()=>console.log('B4 component QA ready'))
