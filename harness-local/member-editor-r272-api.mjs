import assert from 'node:assert/strict'
import {env,doc,setDoc,provision,users,invoke,read,setWriteHook} from './local-api-env-r264.mjs'
import {fromFsDoc} from '../server/_firebaseAdmin.js'
await provision('editor-staff');await provision('editor-reader');const e=await env(),put=(p,v)=>e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),p),v)),get=async p=>fromFsDoc((await read(p)).data),path='communityProfiles/fictional-member'
const original={displayName:'Original',username:'retained_name',points:731,avatarId:'av_1',frameId:'gold',emoteId:'spark',nameColor:'#112233',manualBadges:['founder'],customTag:{label:'Retained',bg:'#123456',text:'#FFFFFF'}}
const send=extra=>invoke('editor-staff',{action:'admin_update_user',targetUid:'fictional-member',nameColor:'#445566',expectedProfile:{nameColor:{exists:true,value:'#112233'}},...extra});let count=0;const check=async(name,fn)=>{await fn();console.log('PASS',++count,name)}
try{await put('admins/'+users['editor-staff'].email,{role:'community_mod',perms:{tickets:true,community:true}});await put(path,original)
await check('ordinary user cannot edit and stale color cannot overwrite',async()=>{assert.equal((await invoke('editor-reader',{action:'admin_update_user',targetUid:'fictional-member',nameColor:'#445566'})).status,403);assert.equal((await send({expectedProfile:{nameColor:{exists:true,value:'#000000'}}})).status,409);assert.deepEqual(await get(path),original)})
await check('failed commit cannot save fields or audit',async()=>{setWriteHook((u,i)=>u.endsWith(':commit')?Response.json({error:'fixture'},{status:503}):undefined);assert.notEqual((await send()).status,200);setWriteHook(null);assert.deepEqual(await get(path),original);assert.equal(((await read('auditLog')).data.documents||[]).length,0)})
await check('name-color changed-field save preserves points frame emote tag and audit',async()=>{assert.equal((await send()).status,200);const after=await get(path);for(const key of ['points','frameId','emoteId','customTag','manualBadges','username'])assert.deepEqual(after[key],original[key]);assert.equal(after.nameColor,'#445566');assert.equal(((await read('auditLog')).data.documents||[]).length,1)})
await check('stale replay cannot duplicate edit or audit',async()=>{assert.equal((await send()).status,409);assert.equal(((await read('auditLog')).data.documents||[]).length,1)})
console.log('COMMUNITY_MEMBER_EDITOR_ATOMIC_PATCH_PASS',count)
}finally{setWriteHook(null);await e.cleanup()}
