import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
const host=process.env.FIRESTORE_EMULATOR_HOST
if(!/^127\.0\.0\.1:\d{2,5}$/.test(host||''))throw Error('Isolated loopback emulator required')
const project='rafeeq-site-content-test',origin='http://'+host,root=`projects/${project}/databases/(default)/documents`,base=origin+'/v1/'+root,realFetch=globalThis.fetch,headers={Authorization:'Bearer owner','Content-Type':'application/json'}
process.env.FIREBASE_PROJECT_ID=project;process.env.FIREBASE_WEB_API_KEY='fixture'
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:project,client_email:'local@example.test',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})})
const [{default:account},{toFsDoc,fromFsDoc}]=await Promise.all([import('../../api/account.js'),import('../../server/_firebaseAdmin.js')])
// A feature row carries provenance now: reviewedAt and reviewedBy are required on every new publication, and the
// reviewer's address must not reach the published copy, so the expected published value is this one without it.
const value=(note='Synthetic train note')=>({schemaVersion:1,features:{services:{title:'Synthetic site title',body:'',titleEn:'',bodyEn:'',reviewedAt:'2026-11-22',reviewedBy:'settings@example.test',source:'https://example.test/services'}},trainNotes:{965:{note,reviewedAt:'2026-11-22',source:'https://example.test/train'}}})
const publishedValue=(note='Synthetic train note')=>{const v=value(note);const {reviewedBy,...services}=v.features.services;return {...v,features:{services}}}
let fault='',commits=0
const boundary=t=>t.mock.method(globalThis,'fetch',async(url,options={})=>{
 const u=new URL(url)
 if(u.hostname==='identitytoolkit.googleapis.com'){const token=JSON.parse(options.body).idToken;return Response.json({users:token?[{localId:token,email:token,emailVerified:true}]:[]})}
 if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'owner',expires_in:3600})
 if(u.hostname!=='firestore.googleapis.com'||!u.pathname.includes('/projects/'+project+'/'))throw Error('External request refused')
 if(u.pathname.includes('/admins/'))return Response.json({fields:toFsDoc({role:'admin',perms:{settings:decodeURIComponent(u.pathname).endsWith('/admins/settings@example.test'),catalog:true}})})
 if(u.pathname.endsWith('/settings/siteContent')&&fault==='current-fail')return new Response('',{status:503})
 if(u.pathname.endsWith('/settings/siteContent:runQuery')&&fault==='history-fail')return new Response('',{status:503})
 if(u.pathname.endsWith(':commit')){
  commits++
  if(fault==='commit-fail')return new Response('',{status:503})
  const body=JSON.parse(options.body)
  if(['audit-collision','version-collision'].includes(fault)){
   const selected=body.writes.find(w=>w.update.name.includes(fault==='audit-collision'?'/auditLog/':'/versions/')),collision=origin+'/v1/'+selected.update.name
   await realFetch(collision,{method:'PATCH',headers,body:JSON.stringify({fields:toFsDoc({collision:true})})})
   const result=await realFetch(origin+u.pathname+u.search,{...options,headers});await realFetch(collision,{method:'DELETE',headers});return result
  }
  if(['lost-response','malformed-commit'].includes(fault)){
   const result=await realFetch(origin+u.pathname+u.search,{...options,headers});assert.equal(result.ok,true)
   if(fault==='lost-response')throw Error('Response lost after commit')
   return Response.json({})
  }
 }
 return realFetch(origin+u.pathname+u.search,{...options,headers})
})
const call=async(operation,data={},email='settings@example.test')=>{const result={};await account({method:'POST',headers:email?{authorization:'Bearer '+email}:{},body:{action:'publish_settings',kind:'siteContent',operation,...data}},{setHeader(){},getHeader(){},status(code){result.status=code;return this},json(body){result.body=body;return this}});return result}
const read=async path=>{const r=await realFetch(base+'/'+path,{headers});return r.ok?await r.json():null}
const put=async(path,data)=>{const r=await realFetch(base+'/'+path,{method:'PATCH',headers,body:JSON.stringify({fields:toFsDoc(data)})});assert.equal(r.ok,true);return r.json()}
const count=async path=>{const r=await realFetch(base+'/'+path+'?pageSize=100',{headers});return((await r.json()).documents||[]).length}
async function reset(){fault='';commits=0;assert.equal((await realFetch(origin+`/emulator/v1/projects/${project}/databases/(default)/documents`,{method:'DELETE'})).ok,true)}
async function initial(){const h=await call('read');assert.equal(h.status,200);const r=await call('save',{baseRevision:h.body.revision,value:value()});assert.equal(r.status,200);return r.body.version}
test('site handler protects settings permission and rejects partial invalid publication without writes',async t=>{
 boundary(t);await reset();assert.equal((await call('read',{},'')).status,401);assert.equal((await call('read',{},'limited@example.test')).status,403)
 assert.equal((await call('save',{value:value()})).status,400)
 for(const bad of [{...value(),features:{unknown:{title:'Hidden'}}},{...value(),trainNotes:{965:{note:'Incomplete'}}},{...value(),schemaVersion:0}])assert.equal((await call('save',{baseRevision:null,value:bad})).status,400)
 assert.equal(commits,0)
})
test('site first publication atomically stores public canonical copy, private version, baseline and audit',async t=>{
 boundary(t);await reset();const id=await initial(),published=fromFsDoc(await read('settings/siteContent'))
 assert.deepEqual(published.trainNotes,value().trainNotes);assert.equal(published.version,id);assert.ok(!JSON.stringify(published).includes('settings@example.test'))
 assert.equal(await count('settings/siteContent/versions'),2);assert.equal(await count('auditLog'),1)
 const audit=await read('auditLog/'+id);assert.ok(audit.fields.ts.timestampValue)
 const history=await call('history');assert.equal(history.status,200);assert.equal(history.body.rows.length,2);assert.ok(!JSON.stringify(history.body).includes('settings@example.test'))
 // Preview is a staff-only read of the stored version, so it carries the full record including the reviewer;
 // only the public canonical copy is stripped.
 assert.deepEqual((await call('preview',{version:id})).body.value,value())
})
test('site concurrent editors cannot overwrite one another or duplicate private history',async t=>{
 boundary(t);await reset();await initial();const h=await call('read')
 const rs=await Promise.all(['A','B'].map(note=>call('save',{baseRevision:h.body.revision,value:value(note)})))
 assert.deepEqual(rs.map(r=>r.status).sort(),[200,409]);assert.equal(await count('auditLog'),2);assert.equal(await count('settings/siteContent/versions'),3)
})
test('site legacy data migrates only when valid and exact unversioned revisions still protect concurrent changes',async t=>{
 boundary(t);await reset();const legacy=value('Old');delete legacy.schemaVersion;await put('settings/siteContent',legacy)
 const h=await call('read');assert.equal(h.status,200);assert.equal(h.body.value.schemaVersion,1)
 await put('settings/siteContent',{...legacy,trainNotes:value('Concurrent').trainNotes})
 assert.equal((await call('save',{baseRevision:h.body.revision,value:value('Must not replace')})).status,409)
 assert.equal(fromFsDoc(await read('settings/siteContent')).trainNotes[965].note,'Concurrent');assert.equal(await count('auditLog'),0)
 for(const invalid of [{features:null},{features:{services:{title:'<b>Old</b>'}}},{trainNotes:{965:{note:'Missing date'}}}]){
  await put('settings/siteContent',invalid);const doc=await read('settings/siteContent');assert.equal((await call('read')).status,422);assert.equal((await call('save',{baseRevision:doc.updateTime,value:value()})).status,422)
 }
})
test('site failed commits or private write collisions leave public content and history unchanged',async t=>{
 boundary(t);await reset();await initial();const h=await call('read'),before=await read('settings/siteContent')
 for(const mode of ['commit-fail','audit-collision','version-collision']){fault=mode;assert.ok([409,503].includes((await call('save',{baseRevision:h.body.revision,value:value('Must not land')})).status));assert.deepEqual(await read('settings/siteContent'),before);assert.equal(await count('auditLog'),1);assert.equal(await count('settings/siteContent/versions'),2)}
})
test('site uncertain commits are not falsely confirmed and stale retries cannot duplicate them',async t=>{
 boundary(t)
 for(const mode of ['lost-response','malformed-commit']){await reset();await initial();const h=await call('read');fault=mode;assert.equal((await call('save',{baseRevision:h.body.revision,value:value('Landed')})).status,503);fault='';assert.equal((await call('read')).body.value.trainNotes[965].note,'Landed');assert.equal((await call('save',{baseRevision:h.body.revision,value:value('Landed')})).status,409);assert.equal(await count('auditLog'),2)}
})
test('site restores preserve immutable source versions and can restore the empty baseline',async t=>{
 boundary(t);await reset();const first=await initial(),snapshot=await read('settings/siteContent/versions/'+first),head=await call('read')
 assert.equal((await call('save',{baseRevision:head.body.revision,value:value('Second')})).status,200)
 let h=await call('read');const r=await call('restore',{baseRevision:h.body.revision,version:first});assert.equal(r.status,200);assert.notEqual(r.body.version,first);assert.deepEqual(await read('settings/siteContent/versions/'+first),snapshot);assert.deepEqual((await call('read')).body.value,publishedValue())
 const baseline=(await call('history')).body.rows.find(row=>row.source==='baseline');h=await call('read');assert.equal((await call('restore',{baseRevision:h.body.revision,version:baseline.id})).status,200);assert.deepEqual((await call('read')).body.value,{schemaVersion:1,features:{},trainNotes:{}})
})
test('site reads distinguish failure from empty and cannot read another content kind history',async t=>{
 boundary(t);await reset();await initial();await put('settings/appContent/versions/foreign',{value:{private:'Foreign content'}})
 assert.equal((await call('preview',{version:'foreign'})).status,404)
 fault='history-fail';assert.equal((await call('history')).status,503);fault='current-fail';assert.equal((await call('read')).status,503)
})
