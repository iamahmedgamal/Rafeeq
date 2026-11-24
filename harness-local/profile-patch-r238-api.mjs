import assert from 'node:assert/strict'
import {provision,users,env,doc,setDoc,invoke,read,setWriteHook} from './selected-api-env.mjs'
for(const name of ['first','staff','limited'])await provision(name)
const e=await env(),uid=users.first.uid
const profile=async()=>(await read('communityProfiles/'+uid)).data.fields
const audits=async()=>((await read('auditLog')).data.documents||[])
try{
 await e.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'admins',users.staff.email),{role:'editor',perms:{tickets:true}});await setDoc(doc(db,'admins',users.limited.email),{role:'editor',perms:{catalog:true}});await setDoc(doc(db,'communityProfiles',uid),{uid,displayName:'Original',username:'original',points:80,manualBadges:[],unknown:'retained'});await setDoc(doc(db,'usernames','original'),{uid})})
 const request={action:'admin_update_user',targetUid:uid,displayName:'Revised',expectedProfile:{displayName:{exists:true,value:'Original'}}}
 assert.equal((await invoke('limited',request)).status,403)
 assert.equal((await invoke('staff',{...request,points:0})).status,400)
 const n=(await audits()).length,r=await invoke('staff',request);assert.equal(r.status,200,JSON.stringify(r));assert.equal((await profile()).points.integerValue,'80');assert.equal((await profile()).unknown.stringValue,'retained');assert.equal((await audits()).length,n+1)
 assert.equal((await invoke('staff',request)).status,409);assert.equal((await profile()).displayName.stringValue,'Revised');assert.equal((await audits()).length,n+1)
 const next={...request,displayName:'Not saved',expectedProfile:{displayName:{exists:true,value:'Revised'}}}
 setWriteHook((url,init)=>url.endsWith(':commit')&&init.body?.includes('admin_profile_patch')?Response.json({error:{status:'ABORTED'}},{status:409}):null)
 assert.equal((await invoke('staff',next)).status,409);setWriteHook(null);assert.equal((await profile()).displayName.stringValue,'Revised');assert.equal((await audits()).length,n+1)
 assert.equal((await invoke('staff',{...next,customTag:{label:'New'},expectedProfile:{displayName:{exists:true,value:'Revised'},customTag:{exists:true,value:null}}})).status,200)
 console.log('PROFILE_PATCH_API_PASS permission/conflict/atomic-audit/unknown-and-points-retained/missing-field')
}finally{setWriteHook(null);await e.cleanup()}
