import assert from 'node:assert/strict'
import {provision,users,env,doc,setDoc,invoke,read,setWriteHook} from './selected-api-env.mjs'
for(const name of ['first','staff'])await provision(name)
const e=await env(),uid=users.first.uid
const data=async path=>(await read(path)).data.fields
try{
 await e.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'admins',users.staff.email),{role:'editor',perms:{tickets:true}});await setDoc(doc(db,'communityProfiles',uid),{uid,displayName:'Original',username:'original',points:80,manualBadges:[],customTag:{label:'Old',bg:'#112233',text:'#FFFFFF'},avatarId:'av_1',frameId:'default',isPro:false,unknown:'retained'});await setDoc(doc(db,'usernames','original'),{uid})})
 const request={action:'admin_update_user',targetUid:uid,customTag:{label:'New credit',bg:'#112233',text:'#FFFFFF'},avatarId:'av_pro_1',frameId:'default',manualBadges:['organized'],expectedProfile:{customTag:{exists:true,value:{label:'Old',bg:'#112233',text:'#FFFFFF'}},avatarId:{exists:true,value:'av_1'},frameId:{exists:true,value:'default'},manualBadges:{exists:true,value:[]}}}
 assert.equal((await invoke('staff',request)).status,200)
 let p=await data('communityProfiles/'+uid);assert.equal(p.points.integerValue,'80');assert.equal(p.unknown.stringValue,'retained');assert.equal(p.isPro.booleanValue,false);assert.equal(p.customTag.mapValue.fields.bg.stringValue,'#112233');assert.equal(p.avatarId.stringValue,'av_pro_1');assert.equal(p.manualBadges.arrayValue.values[0].stringValue,'organized');assert.equal((await read('pointsLedger')).data.documents?.length||0,0)
 const n=(await read('auditLog')).data.documents.length;assert.equal((await invoke('staff',request)).status,409);assert.equal((await read('auditLog')).data.documents.length,n)
 assert.equal((await invoke('staff',{action:'admin_update_user',targetUid:uid,customTag:null,expectedProfile:{customTag:{exists:true,value:request.customTag}}})).status,200);p=await data('communityProfiles/'+uid);assert.equal(p.customTag.nullValue,null);assert.equal(p.points.integerValue,'80')
 const points={action:'admin_update_user',targetUid:uid,points:95,expectedProfile:{points:{exists:true,value:80}}};assert.equal((await invoke('staff',points)).status,400);assert.equal((await invoke('staff',{...points,pointsReason:'Fictional approved adjustment'})).status,200);const ledger=(await read('pointsLedger')).data.documents;assert.equal(ledger.length,1);assert.equal(ledger[0].fields.delta.integerValue,'15');assert.equal(ledger[0].fields.category.stringValue,'admin_adjustment')
 setWriteHook((url,init)=>url.endsWith(':commit')&&init.body?.includes('admin_profile_patch')?Response.json({error:{status:'ABORTED'}},{status:409}):null)
 assert.equal((await invoke('staff',{...points,points:100,expectedProfile:{points:{exists:true,value:95}},pointsReason:'Fictional failed adjustment'})).status,409);setWriteHook(null);assert.equal((await data('communityProfiles/'+uid)).points.integerValue,'95');assert.equal((await read('pointsLedger')).data.documents.length,1)
 console.log('PROFILE_COSMETICS_TAG_CLEAR_BADGE_POINTS_LEDGER_CONFLICT_ATOMIC_PASS')
}finally{setWriteHook(null);await e.cleanup()}
