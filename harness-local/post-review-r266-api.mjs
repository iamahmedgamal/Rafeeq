import assert from 'node:assert/strict'
import {env,doc,setDoc,provision,users,invoke,read,setWriteHook} from './local-api-env-r264.mjs'
import {fromFsDoc} from '../server/_firebaseAdmin.js'
await provision('report-staff');await provision('report-outsider');const e=await env(),put=(p,v)=>e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),p),v)),get=async p=>fromFsDoc((await read(p)).data),send=extra=>invoke('report-staff',{action:'admin_moderate',targetType:'post',postId:'target',reportId:'report',status:'deleted',...extra});let count=0
const check=async(name,fn)=>{await fn();console.log('PASS',++count,name)},seed=async()=>{await put('communityPosts/target',{uid:'fictional',status:'active',body:'Retained fictional text'});await put('communityReports/report',{status:'open',postId:'target',targetType:'post',reason:'spam'})}
try{await put('admins/'+users['report-staff'].email,{role:'editor',perms:{tickets:true}});await seed()
await check('reviewed post changed status/body/author/title rejects stale action',async()=>{for(const field of ['status','body','uid','title']){const expectedContent={status:'active',body:'Retained fictional text',uid:'fictional'};expectedContent[field]='old-value';assert.equal((await send({reportId:undefined,expectedContent})).status,409);assert.equal((await get('communityPosts/target')).status,'active')}})
await check('matching captured content commits status and audit without changing text',async()=>{assert.equal((await send({reportId:undefined,status:'hidden',expectedContent:{status:'active',body:'Retained fictional text',uid:'fictional'}})).status,200);const row=await get('communityPosts/target');assert.equal(row.status,'hidden');assert.equal(row.body,'Retained fictional text');const docs=(await read('auditLog')).data.documents||[];assert.equal(docs.map(fromFsDoc).filter(r=>r.action==='moderate_community_content').length,1)})
console.log('POST_REVIEW_STALE_FIELDS_ATOMIC_SAVE_PASS',count)
}finally{setWriteHook(null);await e.cleanup()}
