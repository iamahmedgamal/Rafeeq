import { VISA_GUIDES } from '../../src/data/visaGuides.js'
import { visaPreparation, visaRowId } from '../../src/utils/visaPreparation.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
const emulator=process.env.FIRESTORE_EMULATOR_HOST
if(!/^127\.0\.0\.1:\d{2,5}$/.test(emulator||''))throw Error('Loopback Firestore emulator required')
const project='rafeeq-app-content-test',origin='http://'+emulator,root=`projects/${project}/databases/(default)/documents`,base=origin+'/v1/'+root
const realFetch=globalThis.fetch,headers={Authorization:'Bearer owner','Content-Type':'application/json'}
process.env.FIREBASE_PROJECT_ID=project;process.env.FIREBASE_WEB_API_KEY='fixture'
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:project,client_email:'fixture@example.test',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})})
const [{default:account},{toFsDoc,fromFsDoc}]=await Promise.all([import('../../api/account.js'),import('../../server/_firebaseAdmin.js')])
const value=(note='Synthetic local note')=>({schemaVersion:1,items:[{kind:'variants',serviceId:'id-card',variantId:'renew',patch:{note},sourceUrl:'https://example.test/source',sourceDate:'2026-11-22'}]})
let fault='',commits=0
const boundary=t=>t.mock.method(globalThis,'fetch',async(url,options={})=>{
 const u=new URL(url)
 if(u.hostname==='identitytoolkit.googleapis.com'){
  const token=JSON.parse(options.body).idToken
  return Response.json({users:token? [{localId:token,email:token,emailVerified:true}]:[]})
 }
 if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'owner',expires_in:3600})
 if(u.hostname!=='firestore.googleapis.com'||!u.pathname.includes('/projects/'+project+'/'))throw Error('External request refused')
 if(decodeURIComponent(u.pathname).endsWith('/admins/settings@example.test'))return Response.json({fields:toFsDoc({role:'admin',perms:{settings:true}})})
 if(u.pathname.includes('/admins/'))return Response.json({fields:toFsDoc({role:'admin',perms:{catalog:true}})})
 const current=u.pathname.endsWith('/settings/appContent'),history=u.pathname.endsWith('/settings/appContent:runQuery')
 if((current&&fault==='current-fail')||(history&&fault==='history-fail'))return new Response('',{status:503})
 if(history&&fault==='history-malformed')return Response.json({rows:[]})
 if(history&&fault==='history-null')return Response.json([{document:null,readTime:'2026-11-22T16:00:00Z'}])
 if(history&&fault==='history-invalid-time')return Response.json([{readTime:'invalid'}])
 if(history&&fault==='history-error-envelope')return Response.json([{readTime:'2026-11-22T16:00:00Z',error:{status:'UNAVAILABLE'}}])
 if(current&&fault==='current-no-revision'){const r=await realFetch(origin+u.pathname+u.search,{...options,headers});const d=await r.json();delete d.updateTime;return Response.json(d)}
 if(u.pathname.endsWith(':commit')){
  commits++
  if(fault==='commit-fail')return Response.json({error:{status:'UNAVAILABLE'}},{status:503})
  const body=JSON.parse(options.body)
  if(['audit-collision','version-collision'].includes(fault)){
   const selected=body.writes.find(w=>w.update.name.includes(fault==='audit-collision'?'/auditLog/':'/versions/'))
   const collision=origin+'/v1/'+selected.update.name
   await realFetch(collision,{method:'PATCH',headers,body:JSON.stringify({fields:toFsDoc({syntheticCollision:true})})})
   const result=await realFetch(origin+u.pathname+u.search,{...options,headers});await realFetch(collision,{method:'DELETE',headers});return result
  }
  if(fault==='lost-response'){const result=await realFetch(origin+u.pathname+u.search,{...options,headers});assert.equal(result.ok,true);throw Error('Synthetic response lost after successful commit')}
  if(fault==='commit-malformed'){const result=await realFetch(origin+u.pathname+u.search,{...options,headers});assert.equal(result.ok,true);return Response.json({})}
 }
 return realFetch(origin+u.pathname+u.search,{...options,headers})
})
const call=async(operation,data={},email='settings@example.test')=>{
 const result={};await account({method:'POST',headers:email?{authorization:'Bearer '+email}:{},body:{action:'publish_settings',kind:'appContent',operation,...data}},{setHeader(){},getHeader(){},status(code){result.status=code;return this},json(body){result.body=body;return this}});return result
}
const put=async(path,value)=>{const r=await realFetch(base+'/'+path,{method:'PATCH',headers,body:JSON.stringify({fields:toFsDoc(value)})});assert.equal(r.ok,true);return r.json()}
const read=async path=>{const r=await realFetch(base+'/'+path,{headers});return r.ok?await r.json():null}
const count=async path=>{const r=await realFetch(base+'/'+path+'?pageSize=100',{headers});if(r.status===404)return 0;return((await r.json()).documents||[]).length}
async function reset(){fault='';commits=0;const r=await realFetch(origin+`/emulator/v1/projects/${project}/databases/(default)/documents`,{method:'DELETE'});assert.equal(r.ok,true)}
async function initial(){const head=await call('read');assert.equal(head.status,200);const saved=await call('save',{baseRevision:head.body.revision,value:value()});assert.equal(saved.status,200);return saved.body.version}

test('app-content actual handler enforces authentication/settings scope and strict targets',async t=>{
 boundary(t);await reset()
 assert.equal((await call('read',{},'')).status,401)
 assert.equal((await call('read',{},'limited@example.test')).status,403)
 assert.equal((await call('save',{value:value()})).status,400)
 assert.equal((await call('save',{baseRevision:null,value:{...value(),items:[{...value().items[0],variantId:'missing'}]}})).status,400)
 assert.equal((await call('save',{baseRevision:null,value:{schemaVersion:1,items:[{kind:'familyVaccines',itemId:'not-wired',patch:{name:'Synthetic'},sourceUrl:'https://example.test',sourceDate:'2026-11-22'}]}})).status,400)
 assert.equal(commits,0)
})
test('first save atomically retains a restorable baseline, public value and private audit',async t=>{
 boundary(t);await reset();const version=await initial(),published=await read('settings/appContent')
 assert.deepEqual(fromFsDoc(published).items,value().items);assert.equal(fromFsDoc(published).version,version)
 assert.ok(!JSON.stringify(fromFsDoc(published)).includes('settings@example.test'))
 assert.equal(await count('settings/appContent/versions'),2);assert.equal(await count('auditLog'),1)
 const event=await read('auditLog/'+version);assert.ok(event.fields.ts.timestampValue)
 const history=await call('history');assert.equal(history.status,200);assert.equal(history.body.rows.length,2)
 assert.ok(!JSON.stringify(history.body).includes('settings@example.test'));assert.ok(!JSON.stringify(history.body).includes('Synthetic local note'))
 const preview=await call('preview',{version});assert.deepEqual(preview.body.value,value());assert.ok(!JSON.stringify(preview.body).includes('settings@example.test'))
})
test('concurrent editors publish exactly one version/audit and the loser sees conflict',async t=>{
 boundary(t);await reset();await initial();const head=await call('read')
 const replies=await Promise.all([call('save',{baseRevision:head.body.revision,value:value('Concurrent A')}),call('save',{baseRevision:head.body.revision,value:value('Concurrent B')})])
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);assert.equal(await count('auditLog'),2);assert.equal(await count('settings/appContent/versions'),3)
})
test('legacy unversioned changes are protected by document revision, not an empty version string',async t=>{
 boundary(t);await reset();await put('settings/appContent',value('Legacy A'));const head=await call('read');await put('settings/appContent',value('Legacy B'))
 assert.equal((await call('save',{baseRevision:head.body.revision,value:value('Would overwrite')})).status,409)
 assert.equal(fromFsDoc(await read('settings/appContent')).items[0].patch.note,'Legacy B');assert.equal(await count('auditLog'),0)
})
test('failed audit/history/current writes cannot leave partial publications',async t=>{
 boundary(t);await reset();await initial();const head=await call('read'),before=await read('settings/appContent')
 for(const mode of ['audit-collision','version-collision','commit-fail']){fault=mode;const result=await call('save',{baseRevision:head.body.revision,value:value('Must not land')});assert.ok([409,503].includes(result.status));assert.deepEqual(await read('settings/appContent'),before);assert.equal(await count('auditLog'),1);assert.equal(await count('settings/appContent/versions'),2)}
})
test('lost commit response is recoverable without a duplicate write or false success',async t=>{
 boundary(t)
 for(const mode of ['lost-response','commit-malformed']){
  await reset();await initial();const head=await call('read');fault=mode
  assert.equal((await call('save',{baseRevision:head.body.revision,value:value('Saved, response lost')})).status,503)
  fault='';assert.equal((await call('read')).body.value.items[0].patch.note,'Saved, response lost')
  assert.equal((await call('save',{baseRevision:head.body.revision,value:value('Saved, response lost')})).status,409)
  assert.equal(await count('auditLog'),2);assert.equal(await count('settings/appContent/versions'),3)
 }
})
test('restore creates a fresh atomic version without mutating its original and can restore empty baseline',async t=>{
 boundary(t);await reset();const first=await initial(),original=await read('settings/appContent/versions/'+first),head=await call('read')
 await call('save',{baseRevision:head.body.revision,value:value('Second version')});const current=await call('read')
 const restored=await call('restore',{baseRevision:current.body.revision,version:first});assert.equal(restored.status,200);assert.notEqual(restored.body.version,first)
 assert.deepEqual(await read('settings/appContent/versions/'+first),original)
 assert.deepEqual((await call('read')).body.value,value())
 const baseline=(await call('history')).body.rows.find(row=>row.source==='baseline'),latest=await call('read')
 assert.equal((await call('restore',{baseRevision:latest.body.revision,version:baseline.id})).status,200)
 assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]})
})
test('invalid existing content, unavailable reads and malformed history are not silently empty',async t=>{
 boundary(t);await reset();await put('settings/appContent',{schemaVersion:1,items:[{bad:true}]})
 assert.equal((await call('read')).status,422);assert.equal((await call('save',{baseRevision:(await read('settings/appContent')).updateTime,value:value()})).status,422)
 await reset();await initial()
 for(const mode of ['current-fail','current-no-revision']){fault=mode;assert.equal((await call('read')).status,503)}
 for(const mode of ['history-fail','history-malformed','history-null','history-invalid-time','history-error-envelope']){fault=mode;assert.equal((await call('history')).status,503)}
 fault='';assert.equal((await call('preview',{version:'missing'})).status,404)
 const head=await call('read');assert.equal((await call('save',{baseRevision:head.body.revision,value:head.body.value})).status,400)
})
test('existing vaccine descriptive fields use the same atomic server route without opening schedule fields',async t=>{
 boundary(t);await reset()
 const next={schemaVersion:1,items:[{kind:'familyVaccines',itemId:'v_flu',patch:{name:'Synthetic descriptive label'},sourceUrl:'https://example.test/health',sourceDate:'2026-11-22'}]}
 assert.equal((await call('save',{baseRevision:null,value:next})).status,200)
 assert.deepEqual((await call('read')).body.value,next)
 assert.equal(await count('settings/appContent/versions'),2);assert.equal(await count('auditLog'),1)
 const head=await call('read')
 assert.equal((await call('save',{baseRevision:head.body.revision,value:{...next,items:[{...next.items[0],patch:{months:'9'}}]}})).status,400)
 assert.equal(await count('settings/appContent/versions'),2)
})

test('variant logistics uses existing atomic publication, denies unauthorized/unknown/unsafe fee state and restores empty baseline',async t=>{
 boundary(t);await reset()
 const row={kind:'variantLogistics',serviceId:'id-card',variantId:'renew',patch:{online:'Synthetic channel',duration:'Synthetic duration',fees:[{label:'Synthetic fee',price:'123',state:'unconfirmed'}]},sourceUrl:'https://example.test/logistics',sourceDate:'2026-11-22'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 for(const patch of [{variantId:'missing'},{variantId:'lost'},{patch:{...row.patch,fees:[{label:'Synthetic fee',price:'123',state:'current'}]}}])assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,...patch}]}})).status,400)
 assert.equal(commits,0)
 const saved=await call('save',{baseRevision:null,value});assert.equal(saved.status,200)
 assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1)
 const head=await call('read'),baseline=(await call('history')).body.rows.find(x=>x.source==='baseline')
 const restored=await call('restore',{baseRevision:head.body.revision,version:baseline.id});assert.equal(restored.status,200);assert.notEqual(restored.body.version,saved.body.version)
 assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]});assert.equal(await count('auditLog'),2)
})
test('diplomatic details publication preserves scope and uses atomic audited revision/restore',async t=>{
 boundary(t);await reset()
 const row={kind:'embassyDetails',cityId:'riyadh',patch:{address:'Synthetic address',phone:'+96612345678',hours:'Confirm first',url:'https://example.test/mission'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-22'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 for(const change of [{cityId:'unknown'},{patch:{...row.patch,lat:30}},{patch:{...row.patch,phone:'javascript:alert(1)'}}])assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,...change}]}})).status,400)
 assert.equal(commits,0);const saved=await call('save',{baseRevision:null,value});assert.equal(saved.status,200);assert.deepEqual((await call('read')).body.value,value)
 const h=await call('read');assert.equal((await call('save',{baseRevision:null,value})).status,409)
 const baseline=(await call('history')).body.rows.find(x=>x.source==='baseline');assert.equal((await call('restore',{baseRevision:h.body.revision,version:baseline.id})).status,200)
 assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]});assert.equal(await count('auditLog'),2)
})

test('visa procedure uses settings-only atomic revisions, retains history on removal and restores without widening scope',async t=>{
 boundary(t);await reset()
 const row={kind:'visaProcedure',countryId:'sa',typeId:'tourist',patch:{steps:['Synthetic step'],where:['Synthetic office, confirm first']},sourceUrl:'https://example.test/procedure',sourceDate:'2026-11-23'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'')).status,401)
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 for(const change of [{countryId:'unknown'},{typeId:'unknown'},{patch:{...row.patch,documents:['Not editable']}},{patch:{...row.patch,eligibility:['Not editable']}},{patch:{...row.patch,fees:['Not editable']}},{patch:{...row.patch,medical:['Not editable']}}])assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,...change}]}})).status,400)
 assert.equal(commits,0)
 const saved=await call('save',{baseRevision:null,value});assert.equal(saved.status,200)
 assert.deepEqual((await call('read')).body.value,value)
 const first=saved.body.version,original=await read('settings/appContent/versions/'+first),head=await call('read')
 fault='commit-fail';assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,503)
 assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1);assert.equal(await count('settings/appContent/versions'),2)
 fault='';const removed=await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}});assert.equal(removed.status,200)
 assert.equal((await call('save',{baseRevision:head.body.revision,value})).status,409)
 assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]});assert.equal(await count('auditLog'),2);assert.equal(await count('settings/appContent/versions'),3)
 const latest=await call('read');assert.equal((await call('restore',{baseRevision:latest.body.revision,version:first},'limited@example.test')).status,403)
 const restored=await call('restore',{baseRevision:latest.body.revision,version:first});assert.equal(restored.status,200);assert.notEqual(restored.body.version,first)
 assert.deepEqual((await call('read')).body.value,value);assert.deepEqual(await read('settings/appContent/versions/'+first),original)
 assert.equal(await count('auditLog'),3);assert.equal(await count('settings/appContent/versions'),4)
})

test('visa document rows use settings-only atomic revisions, removal/history/restore without inherited identities',async t=>{
 boundary(t);await reset()
 const row={kind:'visaDocument',countryId:'sa',typeId:'tourist',rowId:visaRowId(visaPreparation('sa',VISA_GUIDES[0].types[0]).documents[0]),patch:{text:'Synthetic replacement document',classification:'document'},sourceUrl:'https://example.test/procedure',sourceDate:'2026-11-23'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'')).status,401)
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 for(const change of [{countryId:'unknown'},{typeId:'unknown'},{patch:{...row.patch,documents:['Not editable']}},{patch:{...row.patch,eligibility:['Not editable']}},{patch:{...row.patch,fees:['Not editable']}},{patch:{...row.patch,medical:['Not editable']}}])assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,...change}]}})).status,400)
 assert.equal(commits,0)
 const saved=await call('save',{baseRevision:null,value});assert.equal(saved.status,200)
 assert.deepEqual((await call('read')).body.value,value)
 const first=saved.body.version,original=await read('settings/appContent/versions/'+first),head=await call('read')
 fault='commit-fail';assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,503)
 assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1);assert.equal(await count('settings/appContent/versions'),2)
 fault='';const removed=await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}});assert.equal(removed.status,200)
 assert.equal((await call('save',{baseRevision:head.body.revision,value})).status,409)
 assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]});assert.equal(await count('auditLog'),2);assert.equal(await count('settings/appContent/versions'),3)
 const latest=await call('read');assert.equal((await call('restore',{baseRevision:latest.body.revision,version:first},'limited@example.test')).status,403)
 const restored=await call('restore',{baseRevision:latest.body.revision,version:first});assert.equal(restored.status,200);assert.notEqual(restored.body.version,first)
 assert.deepEqual((await call('read')).body.value,value);assert.deepEqual(await read('settings/appContent/versions/'+first),original)
 assert.equal(await count('auditLog'),3);assert.equal(await count('settings/appContent/versions'),4)
})
test('visa eligibility uses actual atomic publication, revision conflict and restorable history without altering other visa fields',async t=>{
 boundary(t);await reset()
 const item={kind:'visaEligibility',countryId:'sa',typeId:'tourist',patch:{eligibility:'Synthetic local eligibility',caveats:['Synthetic local caution']},sourceUrl:'https://example.test/visa',sourceDate:'2026-11-23'}
 const value={schemaVersion:1,items:[item]},head=await call('read')
 const saved=await call('save',{baseRevision:head.body.revision,value});assert.equal(saved.status,200)
 assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1)
 const next=await call('read'),later={schemaVersion:1,items:[{...item,patch:{eligibility:'Revised local eligibility'}}]}
 assert.equal((await call('save',{baseRevision:next.body.revision,value:later})).status,200)
 assert.equal((await call('save',{baseRevision:next.body.revision,value})).status,409)
 const current=await call('read');assert.equal((await call('restore',{baseRevision:current.body.revision,version:saved.body.version})).status,200)
 assert.deepEqual((await call('read')).body.value,value)
 const latest=await call('read');assert.equal((await call('save',{baseRevision:latest.body.revision,value:{schemaVersion:1,items:[{...item,patch:{medical:'Not permitted'}}]}})).status,400)
 assert.equal(await count('auditLog'),3)
})
test('consular guide uses existing strict atomic handler with retained independent content and restorable history',async t=>{
 boundary(t);await reset()
 const item={kind:'consularGuide',itemId:'passport_steps',patch:{docs:'Local synthetic paper',steps:['Local synthetic step'],note:'Local synthetic caution'},sourceUrl:'https://example.test/consular',sourceDate:'2026-11-23'}
 const base=value(),head=await call('read'),next={schemaVersion:1,items:[...base.items,item]}
 const first=await call('save',{baseRevision:head.body.revision,value:next});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,next)
 const current=await call('read');assert.equal((await call('save',{baseRevision:current.body.revision,value:{schemaVersion:1,items:[...base.items,{...item,itemId:'unknown'}]}})).status,400)
 assert.equal((await call('save',{baseRevision:current.body.revision,value:base})).status,200)
 assert.equal((await call('save',{baseRevision:current.body.revision,value:next})).status,409)
 const latest=await call('read');assert.equal((await call('restore',{baseRevision:latest.body.revision,version:first.body.version})).status,200)
 assert.deepEqual((await call('read')).body.value,next);assert.equal(await count('auditLog'),3)
})

test('visa cost and medical scoped publication preserves other kinds with atomic failure revision conflict and fresh restore',async t=>{
 boundary(t);await reset()
 const base=value(),item={kind:'visaPractical',countryId:'sa',typeId:'tourist',patch:{costs:[{label:'Synthetic appointment',amount:'10 USD',state:'source-stated',kind:'appointment',note:'Not a clinic fee or computed total'},{label:'Synthetic total',amount:'غير متاح',state:'unknown',kind:'total'}],medical:'Synthetic local text only'},sourceUrl:'https://example.test/visa',sourceDate:'2026-11-23'}
 const next={schemaVersion:1,items:[...base.items,item]},head=await call('read')
 assert.equal((await call('save',{baseRevision:head.body.revision,value:next},'limited@example.test')).status,403);assert.equal(commits,0)
 for(const change of [{countryId:'missing'},{typeId:'missing'},{patch:{costs:[{...item.patch.costs[0],state:'verified'}]}},{patch:{medical:'',costs:item.patch.costs}}])assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[{...item,...change}]}})).status,400)
 assert.equal(commits,0)
 const first=await call('save',{baseRevision:head.body.revision,value:next});assert.equal(first.status,200)
 assert.deepEqual((await call('read')).body.value,next)
 const original=await read('settings/appContent/versions/'+first.body.version),current=await call('read')
 fault='commit-fail';assert.equal((await call('save',{baseRevision:current.body.revision,value:base})).status,503);assert.deepEqual((await call('read')).body.value,next);assert.equal(await count('auditLog'),1)
 fault='';assert.equal((await call('save',{baseRevision:current.body.revision,value:base})).status,200)
 assert.equal((await call('save',{baseRevision:current.body.revision,value:next})).status,409)
 const latest=await call('read');const restore=await call('restore',{baseRevision:latest.body.revision,version:first.body.version});assert.equal(restore.status,200);assert.notEqual(restore.body.version,first.body.version)
 assert.deepEqual((await call('read')).body.value,next);assert.deepEqual(await read('settings/appContent/versions/'+first.body.version),original);assert.equal(await count('auditLog'),3)
})

test('travel references use same permissioned atomic handler and preserve independent summaries through failure and restore',async t=>{
 boundary(t);await reset()
 const items=[{kind:'travelOverview',countryId:'sa',patch:{intro:'Synthetic country intro'},sourceUrl:'https://example.test/overview',sourceDate:'2026-11-23'},{kind:'travelCenter',countryId:'sa',centerId:'sa-medical-001',patch:{address:'Synthetic center address'},sourceUrl:'https://example.test/center',sourceDate:'2026-11-23'},{kind:'visaContact',countryId:'tr',typeId:'work',patch:{phone:'+20212345678',email:'contact@example.test',appointmentHours:['09:00-12:00']},sourceUrl:'https://example.test/contact',sourceDate:'2026-11-23'}],next={schemaVersion:1,items:[...value().items,...items]},head=await call('read')
 assert.equal((await call('save',{baseRevision:head.body.revision,value:next},'limited@example.test')).status,403);assert.equal(commits,0)
 const first=await call('save',{baseRevision:head.body.revision,value:next});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,next)
 const current=await call('read');fault='commit-fail';assert.equal((await call('save',{baseRevision:current.body.revision,value:value()})).status,503);assert.deepEqual((await call('read')).body.value,next);assert.equal(await count('auditLog'),1)
 fault='';assert.equal((await call('save',{baseRevision:current.body.revision,value:value()})).status,200);assert.equal((await call('save',{baseRevision:current.body.revision,value:next})).status,409)
 const latest=await call('read');const restored=await call('restore',{baseRevision:latest.body.revision,version:first.body.version});assert.equal(restored.status,200);assert.notEqual(restored.body.version,first.body.version);assert.deepEqual((await call('read')).body.value,next);assert.equal(await count('auditLog'),3)
})

test('document issuer stays coupled to reviewed document in atomic save and restorable history',async t=>{
 boundary(t);await reset()
 const g=VISA_GUIDES[0],type=g.types[0],row=visaPreparation(g.id,type).documents[0]
 const item={kind:'visaDocument',countryId:g.id,typeId:type.id,rowId:visaRowId(row),patch:{text:'Synthetic document',classification:'document',issuerText:'Synthetic issuer',issuerUrl:'https://example.test/agency',issuerDirectoryUrl:'https://example.test/directory'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-23'},value={schemaVersion:1,items:[item]},head=await call('read')
 assert.equal((await call('save',{baseRevision:head.body.revision,value},'limited@example.test')).status,403)
 const first=await call('save',{baseRevision:head.body.revision,value});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,value)
 const latest=await call('read');assert.equal((await call('save',{baseRevision:latest.body.revision,value:{schemaVersion:1,items:[{...item,patch:{...item.patch,classification:'guidance'}}]}})).status,400)
 const textOnly={schemaVersion:1,items:[{...item,patch:{text:'New reviewed text',classification:'document'}}]};assert.equal((await call('save',{baseRevision:latest.body.revision,value:textOnly})).status,200)
 assert.equal((await call('save',{baseRevision:latest.body.revision,value})).status,409)
 const current=await call('read');const restore=await call('restore',{baseRevision:current.body.revision,version:first.body.version});assert.equal(restore.status,200);assert.notEqual(restore.body.version,first.body.version);assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),3)
})

test('new variant authoring is revision-safe atomic audited and restorable without changing builtin variants',async t=>{
 boundary(t);await reset()
 const row={kind:'variantCreate',serviceId:'id-card',variantId:'custom-emulator-one',patch:{name:'Synthetic new variant',docs:['Synthetic document'],steps:['Synthetic step'],note:'Synthetic isolated test only'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-25'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,variantId:'renew'}]}})).status,400)
 const first=await call('save',{baseRevision:null,value});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1)
 const head=await call('read'),changed={...value,items:[{...row,patch:{...row.patch,name:'Edited synthetic variant'}}]}
 const replies=await Promise.all([call('save',{baseRevision:head.body.revision,value:changed}),call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})])
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409])
 const before=await read('settings/appContent');fault='commit-fail';assert.equal((await call('save',{baseRevision:before.updateTime,value:{schemaVersion:1,items:[{...row,patch:{...row.patch,name:'Must not commit'}}]}})).status,503);assert.deepEqual(await read('settings/appContent'),before);fault=''
 const latest=await call('read');assert.equal((await call('restore',{baseRevision:latest.body.revision,version:first.body.version})).status,200);assert.deepEqual((await call('read')).body.value,value)
 const baseline=(await call('history')).body.rows.find(x=>x.source==='baseline'),now=await call('read');assert.equal((await call('restore',{baseRevision:now.body.revision,version:baseline.id})).status,200);assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]})
})

test('new country visa addition uses existing settings scope and atomic revision restore without new fee or medical fields',async t=>{
 boundary(t);await reset()
 const row={kind:'visaCreate',countryId:'custom-qa-country',typeId:'custom-qa-visa',patch:{country:'Synthetic country',countryEn:'Synthetic country',intro:'Synthetic only',name:'Synthetic visa',eligibility:'Synthetic eligibility',docs:['Synthetic document'],steps:['Synthetic step'],where:['Synthetic destination'],caveats:['Synthetic caution']},sourceUrl:'https://example.test/source',sourceDate:'2026-11-25'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,patch:{...row.patch,medical:'Unsupported field'}}]}})).status,400)
 const saved=await call('save',{baseRevision:null,value});assert.equal(saved.status,200);assert.equal(await count('auditLog'),1);assert.deepEqual((await call('read')).body.value,value)
 const head=await call('read');assert.equal((await call('save',{baseRevision:null,value:{schemaVersion:1,items:[]}})).status,409)
 fault='commit-fail';assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,503);fault='';assert.deepEqual((await call('read')).body.value,value)
 const baseline=(await call('history')).body.rows.find(x=>x.source==='baseline');assert.equal((await call('restore',{baseRevision:head.body.revision,version:baseline.id})).status,200);assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]})
})

test('school document publication is scoped atomic revision-safe and restorable',async t=>{
 boundary(t);await reset()
 const [{SCHOOL_FLOWS},{schoolDocumentId}]=await Promise.all([import('../../src/data/schoolFlows.js'),import('../../src/utils/schoolContent.js')]),flow=SCHOOL_FLOWS[0]
 const row={kind:'schoolDocument',itemId:flow.id,rowId:schoolDocumentId(flow.docs[0],0),patch:{text:'Synthetic local document',classification:'document',serviceId:'birth-cert'},sourceUrl:'https://example.test/school',sourceDate:'2026-11-25'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,rowId:'missing'}]}})).status,400)
 const first=await call('save',{baseRevision:null,value});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1)
 const head=await call('read');fault='commit-fail';assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,503);fault='';assert.deepEqual((await call('read')).body.value,value)
 assert.equal((await call('save',{baseRevision:null,value})).status,409)
 const changed={schemaVersion:1,items:[{...row,patch:{text:'Synthetic guidance',classification:'guidance'}}]};assert.equal((await call('save',{baseRevision:head.body.revision,value:changed})).status,200)
 const current=await call('read');assert.equal((await call('restore',{baseRevision:current.body.revision,version:first.body.version})).status,200);assert.deepEqual((await call('read')).body.value,value)
})

test('new school document creation is scoped atomic revision-safe and restorable',async t=>{
 boundary(t);await reset()
 const {SCHOOL_FLOWS}=await import('../../src/data/schoolFlows.js'),flow=SCHOOL_FLOWS[0]
 const row={kind:'schoolDocumentCreate',itemId:flow.id,rowId:'custom-new-proof',patch:{text:'Synthetic local document',classification:'document',serviceId:'birth-cert'},sourceUrl:'https://example.test/school',sourceDate:'2026-11-25'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,rowId:'missing'}]}})).status,400)
 const first=await call('save',{baseRevision:null,value});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1)
 const head=await call('read');fault='commit-fail';assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,503);fault='';assert.deepEqual((await call('read')).body.value,value)
 assert.equal((await call('save',{baseRevision:null,value})).status,409)
 const changed={schemaVersion:1,items:[{...row,patch:{text:'Synthetic guidance',classification:'guidance'}}]};assert.equal((await call('save',{baseRevision:head.body.revision,value:changed})).status,200)
 const current=await call('read');assert.equal((await call('restore',{baseRevision:current.body.revision,version:first.body.version})).status,200);assert.deepEqual((await call('read')).body.value,value)
})

test('first variant on unbranched builtin is revision-safe atomic audited and restorable without changing builtin variants',async t=>{
 boundary(t);await reset()
 const row={kind:'variantCreate',serviceId:'tax-card',variantId:'custom-emulator-one',patch:{name:'Synthetic new variant',docs:['Synthetic document'],steps:['Synthetic step'],note:'Synthetic isolated test only'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-25'},value={schemaVersion:1,items:[row]}
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 assert.equal((await call('save',{baseRevision:null,value:{...value,items:[{...row,variantId:'__proto__'}]}})).status,400)
 const first=await call('save',{baseRevision:null,value});assert.equal(first.status,200);assert.deepEqual((await call('read')).body.value,value);assert.equal(await count('auditLog'),1)
 const head=await call('read'),changed={...value,items:[{...row,patch:{...row.patch,name:'Edited synthetic variant'}}]}
 const replies=await Promise.all([call('save',{baseRevision:head.body.revision,value:changed}),call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})])
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409])
 const before=await read('settings/appContent');fault='commit-fail';assert.equal((await call('save',{baseRevision:before.updateTime,value:{schemaVersion:1,items:[{...row,patch:{...row.patch,name:'Must not commit'}}]}})).status,503);assert.deepEqual(await read('settings/appContent'),before);fault=''
 const latest=await call('read');assert.equal((await call('restore',{baseRevision:latest.body.revision,version:first.body.version})).status,200);assert.deepEqual((await call('read')).body.value,value)
 const baseline=(await call('history')).body.rows.find(x=>x.source==='baseline'),now=await call('read');assert.equal((await call('restore',{baseRevision:now.body.revision,version:baseline.id})).status,200);assert.deepEqual((await call('read')).body.value,{schemaVersion:1,items:[]})
})


test('custom variant logistics are paired atomic stale-fenced and removed together',async t=>{
 boundary(t);await reset()
 const creation={kind:'variantCreate',serviceId:'tax-card',variantId:'custom-logistics-proof',patch:{name:'Synthetic case',docs:['Synthetic doc'],steps:['Synthetic step'],note:'Synthetic only'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-25'},logistics={kind:'variantLogistics',serviceId:creation.serviceId,variantId:creation.variantId,patch:{online:'Synthetic logistics',duration:'Unknown duration'},sourceUrl:'https://example.test/logistics',sourceDate:'2026-11-25'},value={schemaVersion:1,items:[creation,logistics]}
 assert.equal((await call('save',{baseRevision:null,value:{schemaVersion:1,items:[logistics]}})).status,400)
 assert.equal((await call('save',{baseRevision:null,value},'limited@example.test')).status,403)
 const saved=await call('save',{baseRevision:null,value});assert.equal(saved.status,200);const head=await call('read');assert.deepEqual(head.body.value,value)
 fault='commit-fail';assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,503);fault='';assert.deepEqual((await call('read')).body.value,value)
 assert.equal((await call('save',{baseRevision:null,value:{schemaVersion:1,items:[]}})).status,409)
 assert.equal((await call('save',{baseRevision:head.body.revision,value:{schemaVersion:1,items:[]}})).status,200);const now=await call('read');assert.equal((await call('restore',{baseRevision:now.body.revision,version:saved.body.version})).status,200);assert.deepEqual((await call('read')).body.value,value)
})
