const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process')
const {initializeTestEnvironment}=require('../node_modules/@firebase/rules-unit-testing'),{doc,setDoc}=require('../node_modules/firebase/firestore')
const root=path.resolve(__dirname,'..'),base='http://127.0.0.1:8803',fixed=process.env.RAFEEQ_REFRESH_FIXED==='1',tag=fixed?'after':'before'
const steps=[{viewport:[1280,1000]}],ev=(eval,wait=100)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<240;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready: '+document.body.innerText.slice(0,1800))})()`,40)
const shot=state=>steps.push({shot:`/downloads/rafeeq-refresh-${tag}-${state}.png`})
ev(`(()=>{const f=window.fetch;window.fetch=(url,init)=>f(typeof url==='string'&&url.startsWith('https://rafeeq-eg.vercel.app')?url.replace('https://rafeeq-eg.vercel.app',location.origin):url,init);return true})()`)
ev(`window.__rfqDevSignIn('refresh@example.test','synthetic-emulator-1').then(()=>true)`,400)
until(`document.body.innerText.includes('حسابات مسجلة بـ Google')`)
ev(`window.stat=label=>{const c=[...document.querySelectorAll('.rf-a-card')].find(c=>c.querySelector('p')?.textContent===label);if(!c)throw Error('Missing stat '+label);return{value:c.querySelector('.rf-num').textContent,text:c.innerText}};window.liveBadge=()=>document.querySelector('nav button[aria-label="الدعم الفني"] .rf-num')?.textContent||'';window.source=label=>{const e=[...document.querySelectorAll('dt')].find(e=>e.textContent===label);return e?.nextElementSibling?.textContent};true`)
until(`stat('حسابات مسجلة بـ Google').value==='1'&&stat('ملفات عليها علامة Pro').value==='1'&&stat('المساعد الذكي (آخر 100 سجل)').value==='1'&&stat('سجلات ربط الإشعارات').value==='1'`)
ev(`(()=>{const summary=[...document.querySelectorAll('summary')].find(e=>e.textContent.includes('حالة مصادر الداشبورد'));summary.parentElement.open=true;return{actualFullDashboardReadyWithSeededSources:true}})()`)
until(`liveBadge()==='1'&&stat('نشطين آخر 30 يوم').text.includes('3 دقايق: 1')`)
shot('ready')
steps.push({hold:['http://127.0.0.1:8085/*']})
ev(`(()=>{[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='تحديث').click();return true})()`,250)
until(`source('المستخدمين')==='جاري التحميل'`)
ev(`(()=>{const labels=['حسابات مسجلة بـ Google','ملفات عليها علامة Pro','المساعد الذكي (آخر 100 سجل)','سجلات ربط الإشعارات'];const values=Object.fromEntries(labels.map(label=>[label,stat(label).value]));if(${JSON.stringify(fixed)}){if(Object.values(values).some(value=>value!=='—'))throw Error('Pending reload reused unqualified old count '+JSON.stringify(values));}else{if(Object.values(values).some(value=>value!=='1'))throw Error('Expected existing retained-value reproduction '+JSON.stringify(values));if(labels.some(label=>stat(label).text.includes('قديمة')))throw Error('Stale values already labeled');}return{phase:'${tag}',sourcePending:true,values}})()`)
ev(`window.scrollTo(0,0);true`)
shot('pending')
steps.push({block:['http://127.0.0.1:8085/*']},{failHeld:true})
until(`source('المستخدمين')!=='جاري التحميل'&&stat('حسابات مسجلة بـ Google').value==='—'`)
ev(`(()=>{for(const label of ['حسابات مسجلة بـ Google','ملفات عليها علامة Pro','المساعد الذكي (آخر 100 سجل)','سجلات ربط الإشعارات'])if(stat(label).value!=='—')throw Error('Failed refresh became old/zero');return{failedRefreshSourcesUnavailable:true}})()`)
shot('failed')
steps.push({block:[]})
ev(`(()=>{[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='تحديث').click();return true})()`,200)
until(`stat('حسابات مسجلة بـ Google').value==='1'&&stat('ملفات عليها علامة Pro').value==='1'&&stat('المساعد الذكي (آخر 100 سجل)').value==='1'&&stat('سجلات ربط الإشعارات').value==='1'`)
ev(`({explicitRetryRecoveredSameSeededSources:true})`)
shot('recovered')
ev(`fetch('/qa/realtime-update').then(x=>x.json()).then(x=>{if(!x.updated)throw Error('Local realtime update failed');return true})`)
until(`liveBadge()===''&&stat('نشطين آخر 30 يوم').text.includes('3 دقايق: 2')`)
ev(`({independentTicketSnapshotUpdatedAfterReconnect:true,independentPresenceSnapshotUpdatedAfterReconnect:true,noPageReload:true})`)
shot('realtime-restored')
async function seed(){
 const account=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'refresh@example.test',password:'synthetic-emulator-1',returnSecureToken:true})})).json()
 await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/rafeeq-22196/accounts:update',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({localId:account.localId,emailVerified:true})})
 const env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync(root+'/firestore.rules','utf8')}})
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore(),now=new Date();for(const [collection,id,data] of [
  ['admins','refresh@example.test',{role:'editor',perms:{settings:true,analytics:true,outbound:true,tickets:true}}],
  ['settings','app',{latestVersion:'2.10.8',latestBuild:300,minSupportedBuild:0,updateMode:'silent'}],
  ['users','qa-google',{provider:'google.com',name:'حساب قياس محلي',lastSeen:now,firstSeen:now,appBuild:300,appVersion:'2.10.8',platform:'android'}],
  ['communityProfiles','qa-profile',{displayName:'ملف قياس محلي',isPro:true}],
  ['fcmTokens','qa-token',{token:'non-deliverable-local-fixture'}],
  ['paymentRequests','qa-payment',{status:'activated',amount:50,currency:'EGP',createdAt:now.toISOString()}],
  ['aiUsageLogs','qa-ai',{ts:now.toISOString(),ok:true,fallbackUsed:false,latencyMs:150}],
  ['presence','qa-presence',{tab:'local-before-reconnect',ts:now}],
  ['tickets','qa-ticket',{uid:'qa-google',status:'open',subject:'تذكرة قياس محلي',text:'نص اختبار معزول',ts:now}],
  ['events','qa-install',{p:'install',ts:now,u:'qa-google'}]
 ])await setDoc(doc(db,collection,id),data)})
 await env.cleanup()
}
async function main(){await seed();const server=spawn('node',[root+'/harness-local/b4-metrics-server.mjs'],{env:{...process.env,RAFEEQ_QA_REALTIME:'1'},stdio:'inherit'});try{for(let i=0;i<60;i++){try{await fetch(base+'/qa/mode');break}catch{await new Promise(r=>setTimeout(r,100))}}const result=spawnSync('node',[root+'/harness-local/cdp-driver.cjs',base+'/#admin',`/downloads/rafeeq-refresh-${tag}-final.png`,JSON.stringify(steps)],{encoding:'utf8',timeout:100000});fs.writeFileSync(`/tmp/rafeeq-refresh-${tag}.log`,result.stdout+result.stderr);console.log(result.stdout);if(result.status)throw Error(result.stderr);console.log('FULL_DASHBOARD_REFRESH_'+tag.toUpperCase()+'_PROOF_PASS')}finally{server.kill()}}
main().catch(e=>{console.error(e);process.exitCode=1})
