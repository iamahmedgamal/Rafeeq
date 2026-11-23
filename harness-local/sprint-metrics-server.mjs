import{createServer}from'vite'
import fs from'node:fs'
import{summarizeAiWindow}from'../src/admin/aiUsageMetrics.js'
const original=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')
let notifyCount=0,authMode='ready',aiMode='ready'
const middleware=async(req,res,next)=>{
 const u=new URL(req.url,'http://127.0.0.1:8820')
 const json=(value,status=200)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 if(u.pathname==='/qa/rules'){
 const denied=u.searchParams.get('deny')==='yes'
 const content=denied?`rules_version = '2'; service cloud.firestore { match /databases/{database}/documents {match /{document=**} {allow read, write: if false;}}}`:original
 const r=await fetch('http://127.0.0.1:8085/emulator/v1/projects/rafeeq-22196:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}})})
 return json({ok:r.ok,denied},r.ok?200:500)
 }
 if(u.pathname==='/qa/mode'){authMode=u.searchParams.get('auth')||authMode;aiMode=u.searchParams.get('ai')||aiMode;return json({authMode,aiMode})}
 if(u.pathname==='/qa/count')return json({notifyCount})
 if(u.pathname==='/api/notify'){for await(const chunk of req){}notifyCount++;return json({ok:true,sent:2,total:3})}
 if(u.pathname==='/api/account'&&authMode==='error')return json({error:'Local unavailable'},503)
 if(u.pathname==='/api/account'&&authMode==='malformed')return json({ok:true,total:-1,byProvider:{'google.com':300},providerMode:'linked-memberships'})
 if(u.pathname==='/api/ai'){let body='';for await(const chunk of req)body+=chunk;const request=JSON.parse(body);if(request.action!=='admin_ai_stats')return json({ok:true,conversations:[],nextBefore:''});if(aiMode==='error')return json({error:'Local unavailable'},503);if(aiMode==='malformed')return json({ok:true,metricVersion:2,total:1});const rows=aiMode==='zero'?[]:[{ts:new Date().toISOString(),ok:true,fallbackUsed:false,latencyMs:100},{ts:new Date().toISOString(),fallbackUsed:true,ok:false,latencyMs:200,reason:'api_error'}, {ts:new Date().toISOString()}];return json({ok:true,...summarizeAiWindow(rows),sampleLimit:10000,partial:false,source:'server-iso-logs'})}
 if(u.pathname==='/api/account')return json({ok:true,total:2,byProvider:{'google.com':1,password:1},providerMode:'linked-memberships',linkedMultiple:0,verified:1,disabled:0,new7:1,new30:1,active30:1,truncated:false})
 if(u.pathname.startsWith('/api/'))return json({error:'Local unavailable source'},503)
 next()
}
const server=await createServer({plugins:[{name:'qa-local-api',configureServer(server){server.middlewares.use(middleware)}}],server:{host:'127.0.0.1',port:8820,strictPort:true,fs:{allow:[process.cwd(),'/downloads/rafeeq-successor/node_modules']}}})
await server.listen();console.log('Sprint metrics Vite ready')
