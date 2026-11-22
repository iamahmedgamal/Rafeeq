const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process')
const {initializeTestEnvironment}=require('../node_modules/@firebase/rules-unit-testing'),{doc,setDoc}=require('../node_modules/firebase/firestore')
const root=path.resolve(__dirname,'..'),base='http://127.0.0.1:8803'
const steps=[{viewport:[1280,1000]}],ev=(eval,wait=100)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<240;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready: '+document.body.innerText.slice(-1800))})()`,40)
const shot=state=>steps.push({shot:`/downloads/rafeeq-users-${state}.png`})
ev(`(()=>{const f=window.fetch;window.fetch=(url,init)=>f(typeof url==='string'&&url.startsWith('https://rafeeq-eg.vercel.app')?url.replace('https://rafeeq-eg.vercel.app',location.origin):url,init);return true})()`)
ev(`window.__rfqDevSignIn('users@example.test','synthetic-emulator-1').then(()=>true)`,400)
until(`document.body.innerText.includes('حسابات مسجلة بـ Google')`)
ev(`document.querySelector('nav button[aria-label="المستخدمون"]').click();true`)
until(`document.querySelector('input[aria-label="البحث في المستخدمين"]')`)
ev(`window.userRows=()=>[...document.querySelectorAll('div[aria-label="جدول المستخدمين"] tbody tr')].map(x=>x.innerText);window.changeValue=(element,value)=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));};true`)
until(`userRows().length===2`)
ev(`changeValue(document.querySelector('select[aria-label="طريقة التسجيل"]'),'anonymous');true`)
until(`userRows().length===1&&userRows()[0].includes('زائر قديم')`)
ev(`changeValue(document.querySelector('select[aria-label="طريقة التسجيل"]'),'all');changeValue(document.querySelector('input[aria-label="البحث في المستخدمين"]'),'احمد');true`)
until(`userRows().length===1&&userRows()[0].includes('أحمد المحلي')`)
ev(`changeValue(document.querySelector('input[aria-label="البحث في المستخدمين"]'),'');[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='خامل').click();true`)
until(`userRows().length===1&&userRows()[0].includes('زائر قديم')`)
ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Pro').click();true`)
until(`userRows().length===1&&userRows()[0].includes('أحمد المحلي')`)
shot('filtered')
steps.push({hold:['http://127.0.0.1:8085/*']})
ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحديث البيانات').click();true`,200)
until(`document.body.innerText.includes('جاري تحميل المستخدمين')`)
ev(`(()=>{if(document.querySelector('input[aria-label="البحث في المستخدمين"]')||userRows().length)throw Error('Cached table still visible');if(![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحديث البيانات')?.disabled)throw Error('Refresh not disabled');return{pendingHidesCachedRowsAndDisablesRetry:true}})()`)
shot('pending')
steps.push({block:['http://127.0.0.1:8085/*']},{failHeld:true})
until(`document.body.innerText.includes('سجلات المستخدمين ما اتحمّلتش')`)
ev(`(()=>{if(userRows().length||document.body.innerText.includes('لا توجد بيانات بعد'))throw Error('Failure misrepresented as data/empty');return{failedSourceNotEmpty:true}})()`)
shot('failed')
steps.push({block:[]})
ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحديث البيانات').click();true`,200)
until(`userRows().length===1&&userRows()[0].includes('أحمد المحلي')`)
ev(`({sameMountedUsersPageRecoveredWithProFilter:true,providerAndSearchAndDormantFilterExercised:true,noReload:true})`)
shot('recovered')
steps.push({viewport:[390,844]})
until(`document.querySelector('ul[aria-label="جدول المستخدمين"]')?.innerText.includes('أحمد المحلي')`)
shot('mobile')
async function seed(){
 const account=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'users@example.test',password:'synthetic-emulator-1',returnSecureToken:true})})).json()
 await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/rafeeq-22196/accounts:update',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({localId:account.localId,emailVerified:true})})
 const env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync(root+'/firestore.rules','utf8')}})
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore(),now=new Date();for(const [collection,id,data] of [
  ['admins','users@example.test',{role:'editor',perms:{settings:true,analytics:true,outbound:true,tickets:true}}],
  ['settings','app',{latestVersion:'2.10.8',latestBuild:300,minSupportedBuild:0,updateMode:'silent'}],
  ['users','qa-google',{provider:'google.com',name:'حساب قياس محلي',lastSeen:now,firstSeen:now,appBuild:300,appVersion:'2.10.8',platform:'android'}],
  ['communityProfiles','qa-google',{displayName:'أحمد المحلي',isPro:true}],
  ['users','qa-anonymous',{provider:'anonymous',name:'زائر قديم',lastSeen:new Date(now.getTime()-50*86400000),firstSeen:new Date(now.getTime()-80*86400000),platform:'web'}],
  ['fcmTokens','qa-token',{token:'non-deliverable-local-fixture'}],
  ['paymentRequests','qa-payment',{status:'activated',amount:50,currency:'EGP',createdAt:now.toISOString()}],
  ['aiUsageLogs','qa-ai',{ts:now.toISOString(),ok:true,fallbackUsed:false,latencyMs:150}],
  ['presence','qa-presence',{tab:'local-before-reconnect',ts:now}],
  ['tickets','qa-ticket',{uid:'qa-google',status:'open',subject:'تذكرة قياس محلي',text:'نص اختبار معزول',ts:now}],
  ['events','qa-install',{p:'install',ts:now,u:'qa-google'}]
 ])await setDoc(doc(db,collection,id),data)})
 await env.cleanup()
}
async function main(){await seed();const server=spawn('node',[root+'/harness-local/b4-metrics-server.mjs'],{env:{...process.env,RAFEEQ_QA_REALTIME:'1'},stdio:'inherit'});try{for(let i=0;i<60;i++){try{await fetch(base+'/qa/mode');break}catch{await new Promise(r=>setTimeout(r,100))}}const result=spawnSync('node',[root+'/harness-local/cdp-driver.cjs',base+'/#admin',`/downloads/rafeeq-users-final.png`,JSON.stringify(steps)],{encoding:'utf8',timeout:100000});fs.writeFileSync(`/tmp/rafeeq-users-refresh.log`,result.stdout+result.stderr);console.log(result.stdout);if(result.status)throw Error(result.stderr);console.log('USERS_FILTER_REFRESH_PROOF_PASS')}finally{server.kill()}}
main().catch(e=>{console.error(e);process.exitCode=1})
