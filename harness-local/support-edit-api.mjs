import fs from 'node:fs'
import { generateKeyPairSync } from 'node:crypto'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
const { initializeTestEnvironment }=require('/downloads/rafeeq-successor/node_modules/@firebase/rules-unit-testing')
const { doc,setDoc }=require('/downloads/rafeeq-successor/node_modules/firebase/firestore')
const project='rafeeq-22196',root='/downloads/rafeeq-successor',base=`http://127.0.0.1:8085/v1/projects/${project}/databases/(default)/documents`
const realFetch=globalThis.fetch
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:project,client_email:'local@test.invalid',private_key:privateKey.export({type:'pkcs8',format:'pem'})})
process.env.FIREBASE_WEB_API_KEY='demo'
let race=false,barrier=[],faultAudit=false
const commitErrors=[]
globalThis.fetch=async(url,init={})=>{
 const u=String(url)
 if(u.startsWith('https://oauth2.googleapis.com/token'))return Response.json({access_token:'owner',expires_in:3600})
 if(u.startsWith('https://identitytoolkit.googleapis.com/'))return realFetch(u.replace('https://identitytoolkit.googleapis.com','http://127.0.0.1:9099/identitytoolkit.googleapis.com'),init)
 if(u.startsWith('https://firestore.googleapis.com/')){
  if(u.endsWith(':commit')&&init.body?.includes('edit_support_reply')){
   if(race)await new Promise(resolve=>{barrier.push(resolve);if(barrier.length===2){race=false;for(const go of barrier)go()}})
   if(faultAudit){const data=JSON.parse(init.body);data.writes.at(-1).update.name=`projects/${project}/databases/(default)/documents/auditLog/collision`;init={...init,body:JSON.stringify(data)}}
  }
  const response=await realFetch(u.replace('https://firestore.googleapis.com','http://127.0.0.1:8085'),init)
  if(u.endsWith(':commit')&&!response.ok)commitErrors.push({http:response.status,...(await response.clone().json())})
  return response
 }
 if(u.startsWith('http://127.0.0.1:'))return realFetch(url,init)
 throw Error('External request blocked: '+u)
}
const {default:handler}=await import(root+'/api/community.js')
const users={}
async function user(label,verified=true){const email=label+'@example.test';const j=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'synthetic-emulator-1',returnSecureToken:true})})).json();assert.ok(j.localId)
 if(verified)await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts:update',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({localId:j.localId,emailVerified:true})})
 const signed=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'synthetic-emulator-1',returnSecureToken:true})})).json()
 return users[label]={uid:j.localId,email,token:signed.idToken}}
async function call(who,patch={}){let status=200,result;const req={method:'POST',headers:{authorization:'Bearer '+users[who].token,origin:'http://localhost:8803'},body:{action:'admin_edit_support_reply',ticketId:'ticket',messageId:'own',text:'Replacement',expectedText:'Original',...patch}};const res={setHeader(){},getHeader(){},status(code){status=code;return this},json(body){result=body;return this},end(){return this}};await handler(req,res);return{status,...result}}
async function read(path,token='owner'){const r=await fetch(base+'/'+path,{headers:{Authorization:'Bearer '+token}});return{status:r.status,data:await r.json()}}
const fields=raw=>raw.fields
let count=0
const check=async(name,fn)=>{await fn();count++;console.log('PASS',name)}
for(const label of ['customer','staff','other-staff','settings-only','super'])await user(label)
await user('unverified',false)
const env=await initializeTestEnvironment({projectId:project,firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync(root+'/firestore.rules','utf8')}})
try{
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const label of ['staff','other-staff'])await setDoc(doc(db,'admins',users[label].email),{role:'editor',perms:{tickets:true}});await setDoc(doc(db,'admins',users['settings-only'].email),{role:'editor',perms:{settings:true}});await setDoc(doc(db,'admins',users.super.email),{role:'superadmin',perms:{}});await setDoc(doc(db,'admins',users.unverified.email),{role:'editor',perms:{tickets:true}})
 await setDoc(doc(db,'tickets','ticket'),{uid:users.customer.uid,status:'closed',lastBy:'staff',unreadUser:true,lastReply:'Original',text:'Initial customer message',ts:new Date(),updatedAt:new Date()})
 const messages={own:{by:'staff',staff:users.staff.email,text:'Original',ts:new Date()},older:{by:'staff',staff:users.staff.email,text:'Older reply',ts:new Date(Date.now()-60000)},customer:{by:'user',text:'Customer text',ts:new Date(Date.now()-120000)},legacy:{by:'staff',text:'Legacy unknown sender',ts:new Date(Date.now()-180000)}}
 for(const[id,value]of Object.entries(messages))await setDoc(doc(db,'tickets','ticket','thread',id),value)
 await setDoc(doc(db,'auditLog','collision'),{by:users.staff.email,action:'fixture',ts:new Date()})
 })
 const originalTicket=fields((await read('tickets/ticket')).data),originalMessage=fields((await read('tickets/ticket/thread/own')).data)
 const audits=async()=>(await read('auditLog')).data.documents||[]
 await check('customer, settings-only, other staff, unverified staff cannot edit this recorded reply',async()=>{for(const who of ['customer','settings-only','other-staff','unverified'])assert.ok([401,403].includes((await call(who)).status));assert.equal((await audits()).length,1)})
 await check('recorded staff cannot edit customer or unattributed legacy replies',async()=>{for(const messageId of ['customer','legacy'])assert.equal((await call('staff',{messageId,expectedText:messageId==='customer'?'Customer text':'Legacy unknown sender'})).status,403)})
 await check('own staff edit preserves closed/unread/creation metadata and writes private timestamped audit atomically',async()=>{
 assert.equal((await call('staff')).status,200)
 const ticket=fields((await read('tickets/ticket')).data),message=fields((await read('tickets/ticket/thread/own')).data)
 assert.deepEqual(ticket,{...originalTicket,lastReply:{stringValue:'Replacement'}});assert.deepEqual(message,{...originalMessage,text:{stringValue:'Replacement'}})
 const audit=(await audits()).find(d=>d.fields.action.stringValue==='edit_support_reply');assert.equal(audit.fields.previousText.stringValue,'Original');assert.equal(audit.fields.nextText.stringValue,'Replacement');assert.ok(audit.fields.ts.timestampValue)
 assert.equal((await read(audit.name.split('/documents/')[1],users.customer.token)).status,403)
 assert.equal((await read(audit.name.split('/documents/')[1],users.staff.token)).status,403)
 assert.equal((await read(audit.name.split('/documents/')[1],users.super.token)).status,200)
 })
 await check('stale edit rejected without another audit, unchanged edit does not create audit',async()=>{const n=(await audits()).length;assert.equal((await call('staff')).status,409);assert.equal((await call('staff',{expectedText:'Replacement',text:'Replacement'})).status,200);assert.equal((await audits()).length,n)})
 await check('editing older reply does not overwrite latest-message preview',async()=>{assert.equal((await call('staff',{messageId:'older',expectedText:'Older reply',text:'Updated older reply'})).status,200);assert.equal((await read('tickets/ticket')).data.fields.lastReply.stringValue,'Replacement')})
 await check('concurrent editors save exactly one replacement and one audit',async()=>{const n=(await audits()).length;race=true;barrier=[];const result=await Promise.all(['First concurrent','Second concurrent'].map(text=>call('staff',{expectedText:'Replacement',text})));console.log('race statuses',result.map(r=>r.status));assert.equal(result.filter(r=>r.status===200).length,1);assert.equal((await audits()).length,n+1)})
 await check('an audit collision rolls back text and preview, not a partial edit',async()=>{const before=(await read('tickets/ticket/thread/own')).data.fields.text.stringValue,n=(await audits()).length;faultAudit=true;const result=await call('staff',{expectedText:before,text:'Must not partially save'});faultAudit=false;assert.notEqual(result.status,200);assert.equal((await read('tickets/ticket/thread/own')).data.fields.text.stringValue,before);assert.equal((await read('tickets/ticket')).data.fields.lastReply.stringValue,before);assert.equal((await audits()).length,n)})
 await check('customer can read replacement but still cannot directly update the closed thread',async()=>{const got=await read('tickets/ticket/thread/own',users.customer.token);assert.equal(got.status,200);assert.equal(Object.keys(got.data.fields).some(k=>/edit|previous|audit/i.test(k)),false);const r=await fetch(base+'/tickets/ticket/thread/own?updateMask.fieldPaths=text',{method:'PATCH',headers:{Authorization:'Bearer '+users.customer.token,'Content-Type':'application/json'},body:JSON.stringify({fields:{text:{stringValue:'Denied'}}})});assert.equal(r.status,403)})
 console.log(JSON.stringify({checks:count,commitErrors},null,2))
}finally{await env.cleanup()}
