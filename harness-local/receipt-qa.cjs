const {spawn,spawnSync}=require('node:child_process')
const fs=require('node:fs')
const {initializeTestEnvironment}=require('/downloads/rafeeq-successor/node_modules/@firebase/rules-unit-testing')
const {doc,setDoc}=require('/downloads/rafeeq-successor/node_modules/firebase/firestore')
const root='/downloads/rafeeq-successor',project='rafeeq-22196',rules=fs.readFileSync(root+'/firestore.rules','utf8')
const firestore='http://127.0.0.1:8085',base=firestore+'/v1/projects/'+project+'/databases/(default)/documents'
async function main(){
 const result=spawnSync('node',['--test','tests/emulator/supportAtomic.test.mjs'],{cwd:root,encoding:'utf8'});fs.writeFileSync('/tmp/support-receipt-rules.log',result.stdout+result.stderr);if(result.status!==0)throw Error('Rule tests failed')
 const a=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'reporter@example.test',password:'synthetic-emulator-1',returnSecureToken:true})})).json()
 if(!a.localId)throw Error('Synthetic sign-up failed')
 const negativeRules=rules.replace('allow update: if (authed() && resource.data.uid == request.auth.uid',"allow update: if (id != 'receipt-denied' && authed() && resource.data.uid == request.auth.uid")
 if(negativeRules===rules)throw Error('Test-only rule guard anchor missing')
 const env=await initializeTestEnvironment({projectId:project,firestore:{host:'127.0.0.1',port:8085,rules:negativeRules}})
 await env.withSecurityRulesDisabled(async c=>{
  const db=c.firestore();await setDoc(doc(db,'communityProfiles',a.localId),{displayName:'عميل اختبار محلي',username:'receipt_owner',points:0})
  for(const [id,status,label] of [['receipt-answered','answered','قراءة بعد الرد'],['receipt-closed','closed','قراءة بعد الإغلاق'],['receipt-denied','closed','فشل علامة القراءة']]){
   await setDoc(doc(db,'tickets',id),{uid:a.localId,name:'عميل اختبار محلي',email:'reporter@example.test',text:'محادثة اختبار محلية',kind:label,serviceId:'suggestion',status,lastBy:'staff',unreadUser:true,ts:new Date(),updatedAt:new Date()})
   await setDoc(doc(db,'tickets',id,'thread','staff-reply'),{by:'staff',staff:'staff2@example.test',text:'وصلنا سؤالك وده رد فريق رفيق.',ts:new Date()})
  }
 });await env.cleanup()
 const steps=[]
 const ev=(evalCode,wait=300)=>steps.push({eval:evalCode,wait})
 const click=label=>ev('(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+');if(!b)throw Error("Button missing");b.click();return true})()',900)
 const open=label=>ev('(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.includes('+JSON.stringify(label)+'));if(!b)throw Error("Ticket missing");b.click();return true})()',1200)
 const check=(id,status,unread)=>ev('fetch('+JSON.stringify(base+'/tickets/'+id)+',{headers:{Authorization:"Bearer owner"}}).then(r=>r.json()).then(d=>{if(d.fields.status.stringValue!=='+JSON.stringify(status)+'||d.fields.unreadUser.booleanValue!=='+JSON.stringify(unread)+')throw Error("Receipt/status mismatch");return {ticket:'+JSON.stringify(id)+',status:d.fields.status.stringValue,unread:d.fields.unreadUser.booleanValue}})',100)
 ev('window.__rfqDevSignIn("reporter@example.test","synthetic-emulator-1").then(()=>1)',1000)
 ev('[...document.querySelectorAll("button")].filter(x=>x.textContent.trim()==="فهمت").forEach(x=>x.click())',100)
 open('قراءة بعد الرد');check('receipt-answered','answered',false);steps.push({shot:'/downloads/support-receipt-answered.png'});click('رجوع')
 open('قراءة بعد الإغلاق');check('receipt-closed','closed',false)
 ev('(()=>{if([...document.querySelectorAll("input")].some(x=>x.placeholder==="اكتب رسالتك..."))throw Error("Closed composer reappeared");return {closedHistory:document.body.innerText.includes("تم إغلاق هذه التذكرة")}})()',100)
 steps.push({shot:'/downloads/support-receipt-closed.png'});click('رجوع')
 open('فشل علامة القراءة');ev('new Promise(r=>setTimeout(r,4000)).then(()=>{if(!document.body.innerText.includes("علامة القراءة ما اتحفظتش"))throw Error("Missing receipt failure");return true})',100)
 check('receipt-denied','closed',true);steps.push({shot:'/downloads/support-receipt-retry.png'})
 ev('fetch('+JSON.stringify(firestore+'/emulator/v1/projects/'+project+':securityRules')+',{method:"PUT",body:JSON.stringify('+JSON.stringify({rules:{files:[{content:rules}]}})+')}).then(r=>{if(!r.ok)throw Error("Restore test rules failed");return r.status})',300)
 click('إعادة حفظ علامة القراءة');check('receipt-denied','closed',false)
 ev('(()=>{if(document.body.innerText.includes("علامة القراءة ما اتحفظتش"))throw Error("Stale receipt error");return {manualRetrySaved:true,noCustomerEditLabel:!document.body.innerText.includes("edited")}})()',100)
 steps.push({shot:'/downloads/support-receipt-retried.png'})
 fs.writeFileSync('/tmp/support-receipt-steps.json',JSON.stringify(steps))
 const server=spawn('node',['/tmp/rt-server.mjs'],{stdio:['ignore',fs.openSync('/tmp/support-receipt-server.log','w'),'inherit']})
 try{
  await new Promise(r=>setTimeout(r,500))
  const browser=spawnSync('node',['/tmp/cdp-hubs.cjs','http://127.0.0.1:8803/?tab=suggest','/downloads/support-receipt-final.png',JSON.stringify(steps)],{encoding:'utf8',timeout:70000})
  fs.writeFileSync('/tmp/support-receipt-ui.log',browser.stdout+browser.stderr)
  if(browser.status!==0)throw Error('Actual UI failed: '+browser.stderr.slice(-1200))
  console.log(browser.stdout.slice(-2400))
 }finally{server.kill()}
 console.log('Owner receipt rule checks and answered/closed/error/retry UI passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
