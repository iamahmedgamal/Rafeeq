import assert from 'node:assert/strict'
import {env,doc,setDoc,provision,users,invoke,read} from './identity-r162-env.mjs'
import {fromFsDoc} from '../server/_firebaseAdmin.js'
await provision('identity-reader');await provision('identity-staff');const e=await env(),u=users['identity-reader'],s=users['identity-staff']
const put=(path,value)=>e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),path),value)),get=async path=>fromFsDoc((await read(path)).data)
try{
 await put('admins/'+s.email,{role:'editor',perms:{users:true,tickets:true}})
 await put('communityProfiles/'+u.uid,{uid:u.uid,displayName:'',username:'x',points:0,sentinel:{keep:true},gender:'male',nameColor:'#123456',avatarId:'av_1'})
 await put('usernames/x',{uid:u.uid})
 const save=extra=>invoke('identity-reader',{action:'update_profile',username:'x',avatarId:'av_1',...extra})
 assert.equal((await save({displayName:' '})).status,400)
 assert.equal((await save({displayName:'علي'})).status,200)
 assert.equal((await get('communityProfiles/'+u.uid)).username,'x');assert.equal((await get('communityProfiles/'+u.uid)).sentinel.keep,true);assert.equal((await get('communityProfiles/'+u.uid)).gender,'male');assert.equal((await get('communityProfiles/'+u.uid)).nameColor,'#123456')
 assert.equal((await save({displayName:'مي'})).status,200)
 assert.equal((await save({displayName:'mi',username:''})).status,400)
 assert.equal((await save({displayName:'x'.repeat(41)})).status,400)
 assert.equal((await invoke('identity-staff',{action:'admin_update_user',targetUid:u.uid,displayName:'',username:'x'})).status,400)
 assert.equal((await invoke('identity-staff',{action:'admin_update_user',targetUid:u.uid,displayName:'علي',username:''})).status,400)
 assert.equal((await get('communityProfiles/'+u.uid)).displayName,'مي')
 await put('communityProfiles/'+u.uid,{uid:u.uid,displayName:'',username:'x',points:0})
 assert.equal((await invoke('identity-staff',{action:'admin_update_user',targetUid:u.uid,points:2,pointsReason:'Synthetic adjustment'})).status,200)
 assert.equal((await get('communityProfiles/'+u.uid)).displayName,'')
 assert.equal((await invoke('identity-reader',{action:'create_post',title:'Synthetic post',body:'Synthetic body'})).status,400)
 assert.equal((await invoke('identity-reader',{action:'update_profile',displayName:'مي',username:'',avatarId:'av_1'})).status,400)
 const long='member_'.repeat(9)+'a';await put('communityProfiles/'+u.uid,{uid:u.uid,displayName:'مي',username:long,points:0});await put('usernames/'+long,{uid:u.uid});assert.equal((await invoke('identity-reader',{action:'update_profile',displayName:'علي',username:long,avatarId:'av_1'})).status,200);assert.equal((await get('communityProfiles/'+u.uid)).username,long)
 console.log('IDENTITY_ACTUAL_API_PASS blank rejected, short Arabic accepted, existing short username retained, metadata retained, admin erase rejected')
}finally{await e.cleanup()}
