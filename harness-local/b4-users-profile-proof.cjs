const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process')
const {initializeTestEnvironment}=require('../node_modules/@firebase/rules-unit-testing'),{doc,setDoc}=require('../node_modules/firebase/firestore')
const root=path.resolve(__dirname,'..'),base='http://127.0.0.1:8803'
const fixed=process.env.RAFEEQ_PROFILE_FIXED==='1',tag=fixed?'after':'before'
const steps=[{viewport:[1280,1000]}],ev=(eval,wait=100)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<240;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready: '+document.body.innerText.slice(-1800))})()`,40)
const shot=state=>steps.push({shot:`/downloads/rafeeq-users-profile-${tag}-${state}.png`})
ev(`(()=>{const f=window.fetch;window.fetch=(url,init)=>f(typeof url==='string'&&url.startsWith('https://rafeeq-eg.vercel.app')?url.replace('https://rafeeq-eg.vercel.app',location.origin):url,init);return true})()`)
ev(`window.__rfqDevSignIn('users@example.test','synthetic-emulator-1').then(()=>true)`,400)
until(`document.body.innerText.includes('حسابات مسجلة بـ Google')`)
ev(`document.querySelector('nav button[aria-label="المستخدمون"]').click();true`)
until(`document.querySelector('input[aria-label="البحث في المستخدمين"]')`)
ev(`window.userRows=()=>[...document.querySelectorAll('div[aria-label="جدول المستخدمين"] tbody tr')].map(x=>x.innerText);window.exportButton=()=>[...document.querySelectorAll('button')].find(x=>x.textContent.includes('تصدير الملخص'));window.refresh=()=>[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحديث البيانات').click();[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Pro').click();true`)
until(`userRows().length===1&&userRows()[0].includes('أحمد المحلي')`)
ev(`fetch('/qa/profile-source?mode=denied').then(x=>x.json()).then(x=>{if(!x.updated)throw Error('Denied-mode fixture failed');return true})`)
ev(`refresh();true`)
until(`document.querySelector('input[aria-label="البحث في المستخدمين"]')&&userRows().length===0`)
ev(`(()=>{const unavailable=document.body.innerText.includes('فلتر Pro مش متاح');const empty=document.body.innerText.includes('لا توجد بيانات بعد');if(${JSON.stringify(fixed)}){if(!unavailable||empty||!exportButton().disabled)throw Error('Profile failure still looks empty/exportable');}else{if(unavailable||!empty||exportButton().disabled)throw Error('Expected old false-empty/export defect');}return{profileOnlyReadDenied:true,usersReadSucceeded:true,oldFalseEmpty:empty,profileUnavailableWarning:unavailable,exportDisabled:exportButton().disabled}})()`)
shot('denied')
steps.push({viewport:[390,844]})
shot('mobile-denied')
ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='الكل').click();true`)
until(`userRows().length===2`)
ev(`(()=>{if(exportButton().disabled)throw Error('Unrelated all-users filter blocked');return{nonProFilterStillUsable:true}})()`)
ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Pro').click();true`)
ev(`fetch('/qa/profile-source?mode=ready').then(x=>x.json()).then(x=>{if(!x.updated)throw Error('Ready-mode fixture failed');return true})`)
ev(`refresh();true`)
until(`userRows().length===1&&userRows()[0].includes('أحمد المحلي')`)
ev(`(()=>{if(exportButton().disabled||document.body.innerText.includes('فلتر Pro مش متاح'))throw Error('Pro source did not recover');return{restoredProfileReadRetainsProFilter:true,noReload:true}})()`)
shot('recovered')
if(fixed){
 ev(`fetch('/qa/profile-source?mode=empty').then(x=>x.json()).then(x=>{if(!x.updated)throw Error('Empty-profile fixture failed');return true})`)
 ev(`refresh();true`)
 until(`document.querySelector('input[aria-label="البحث في المستخدمين"]')&&document.body.innerText.includes('لا توجد بيانات بعد')`)
 ev(`(()=>{if(exportButton().disabled||document.body.innerText.includes('فلتر Pro مش متاح'))throw Error('Confirmed empty profile source still unavailable');const pro=[...document.querySelectorAll('.rf-a-card')].find(x=>x.querySelector('p')?.textContent==='Pro');if(pro?.querySelector('.rf-num')?.textContent!=='0')throw Error('Confirmed empty not zero');return{confirmedEmptyProfileSourceIsKnownZero:true,unavailableDistinguishedFromEmpty:true}})()`)
 shot('confirmed-empty')
}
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
async function main(){await seed();const server=spawn('node',[root+'/harness-local/b4-metrics-server.mjs'],{env:{...process.env,RAFEEQ_QA_PROFILE_FAILURE:'1'},stdio:'inherit'});try{for(let i=0;i<60;i++){try{await fetch(base+'/qa/mode');break}catch{await new Promise(r=>setTimeout(r,100))}}const result=spawnSync('node',[root+'/harness-local/cdp-driver.cjs',base+'/#admin',`/downloads/rafeeq-users-profile-${tag}-final.png`,JSON.stringify(steps)],{encoding:'utf8',timeout:100000});fs.writeFileSync(`/tmp/rafeeq-users-profile-${tag}.log`,result.stdout+result.stderr);console.log(result.stdout);if(result.status)throw Error(result.stderr);console.log('USERS_PROFILE_SOURCE_'+tag.toUpperCase()+'_PROOF_PASS')}finally{server.kill()}}
main().catch(e=>{console.error(e);process.exitCode=1})
