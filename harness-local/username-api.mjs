import assert from 'node:assert/strict'
import {provision,users,env,doc,setDoc,invoke,read,setWriteHook} from './local-api-env.mjs'
for(const label of ['first','second','staff','limited'])await provision(label)
const e=await env();let count=0
const check=async(name,fn)=>{await fn();console.log('PASS',name);count++}
const username=async uid=>(await read('communityProfiles/'+uid)).data.fields.username.stringValue
const admin=(uid,name)=>invoke('staff',{action:'admin_update_user',targetUid:uid,username:name})
const own=(who,name)=>invoke(who,{action:'update_profile',displayName:'Updated local name',username:name})
const audits=async()=>((await read('auditLog')).data.documents||[]).length
try{
 await e.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const label of ['first','second']){
 await setDoc(doc(db,'communityProfiles',users[label].uid),{uid:users[label].uid,displayName:'Local test account',username:label+'_user',avatarId:'av_1',frameId:'default',points:0,manualBadges:[],createdAt:new Date().toISOString()})
 await setDoc(doc(db,'usernames',label+'_user'),{uid:users[label].uid})
 }await setDoc(doc(db,'admins',users.staff.email),{role:'editor',perms:{tickets:true}});await setDoc(doc(db,'admins',users.limited.email),{role:'editor',perms:{catalog:true}});await setDoc(doc(db,'settings','moderation'),{reservedUsernames:['custom_locked']})})
 await check('ordinary/limited accounts cannot assign admin exceptions',async()=>{for(const who of ['first','limited'])assert.equal((await invoke(who,{action:'admin_update_user',targetUid:users.first.uid,username:'a'})).status,403)})
 await check('staff assigns1-character identity and its owner preserves it on unrelated save',async()=>{assert.equal((await admin(users.first.uid,'a')).status,200);assert.equal(await username(users.first.uid),'a');assert.equal((await read('usernames/a')).data.fields.uid.stringValue,users.first.uid);assert.equal((await read('usernames/first_user')).status,404);assert.equal((await own('first','a')).status,200);assert.equal(await username(users.first.uid),'a')})
 const long='test_account_'+'x'.repeat(51);assert.equal(long.length,64)
 await check('staff assigns all64 characters and unrelated own-profile save preserves them without claiming a prefix',async()=>{assert.equal((await admin(users.first.uid,long)).status,200);assert.equal(await username(users.first.uid),long);assert.equal((await own('first',long)).status,200);assert.equal(await username(users.first.uid),long);assert.equal((await read('usernames/'+long)).data.fields.uid.stringValue,users.first.uid);assert.equal((await read('usernames/'+long.slice(0,20))).status,404)})
 await check('normal new choices retain length limits; privileged path rejects invalid/overlong input',async()=>{for(const value of ['ab','n'.repeat(64)])assert.equal((await own('second',value)).status,400);for(const value of ['a'.repeat(65),'bad/path','two words',''])assert.equal((await admin(users.first.uid,value)).status,400);assert.equal(await username(users.first.uid),long)})
 await check('reserved core, configured and distinguished patterns deny new ordinary claims without confiscation',async()=>{for(const name of ['admin_team','custom_locked','11111','abcdef','support_team'])assert.equal((await own('second',name)).status,403);assert.equal((await own('second','ahmedgamal')).status,200);assert.equal((await admin(users.second.uid,'official_team')).status,200);assert.equal((await own('second','official_team')).status,200)})
 await check('an already-owned name cannot be reassigned by staff',async()=>{assert.equal((await admin(users.second.uid,long)).status,409);assert.equal(await username(users.second.uid),'official_team');assert.equal((await read('usernames/'+long)).data.fields.uid.stringValue,users.first.uid)})
 await check('two privileged concurrent assignments produce one owner and no loser profile change',async()=>{
 const before=[await username(users.first.uid),await username(users.second.uid)],n=await audits();let gate=[],active=true
 setWriteHook(async(url,init)=>{if(active&&url.endsWith(':commit')&&init.body?.includes('/usernames/race_handle'))await new Promise(go=>{gate.push(go);if(gate.length===2){active=false;gate.forEach(f=>f())}})})
 const results=await Promise.all([admin(users.first.uid,'race_handle'),admin(users.second.uid,'race_handle')]);setWriteHook(null)
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);const winner=results.findIndex(r=>r.status===200),loser=1-winner,ids=[users.first.uid,users.second.uid]
 assert.equal((await read('usernames/race_handle')).data.fields.uid.stringValue,ids[winner]);assert.equal(await username(ids[loser]),before[loser]);assert.equal((await read('usernames/'+before[loser])).data.fields.uid.stringValue,ids[loser]);assert.equal(await audits(),n+1)
 })
 await check('registry service failure is not treated as name availability',async()=>{const before=await username(users.first.uid);setWriteHook((url)=>url.endsWith('/usernames/unverified_name')?Response.json({}, {status:503}):null);assert.equal((await admin(users.first.uid,'unverified_name')).status,503);setWriteHook(null);assert.equal(await username(users.first.uid),before);assert.equal((await read('usernames/unverified_name')).status,404)})
 await check('ordinary profile and name registry fail together, not as separate successful/ignored commits',async()=>{
 const before=await username(users.first.uid),n=await audits()
 setWriteHook((url,init)=>{if(url.endsWith(':commit')&&init.body?.includes('/usernames/atomic_no_save')){const body=JSON.parse(init.body);const claim=body.writes.find(w=>w.update?.name.endsWith('/usernames/atomic_no_save'));if(claim){claim.currentDocument={exists:true};return {...init,body:JSON.stringify(body)}}}return null})
 assert.equal((await own('first','atomic_no_save')).status,409);setWriteHook(null)
 assert.equal(await username(users.first.uid),before);assert.equal((await read('usernames/'+before)).data.fields.uid.stringValue,users.first.uid);assert.equal((await read('usernames/atomic_no_save')).status,404);assert.equal(await audits(),n)
 })
 await check('ordinary concurrent claims also save one profile/owner only',async()=>{
 const ids=[users.first.uid,users.second.uid],before=await Promise.all(ids.map(username));let pending=[],active=true
 setWriteHook(async(url,init)=>{if(active&&url.endsWith(':commit')&&init.body?.includes('/usernames/ordinary_race'))await new Promise(go=>{pending.push(go);if(pending.length===2){active=false;pending.forEach(f=>f())}})})
 const results=await Promise.all([own('first','ordinary_race'),own('second','ordinary_race')]);setWriteHook(null)
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);const loser=results.findIndex(r=>r.status!==200);assert.equal(await username(ids[loser]),before[loser]);assert.equal((await read('usernames/'+before[loser])).data.fields.uid.stringValue,ids[loser])
 })
 await check('an old mapping owned by somebody else is never deleted',async()=>{await e.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'communityProfiles',users.first.uid),{username:'mislinked'},{merge:true});await setDoc(doc(c.firestore(),'usernames','mislinked'),{uid:users.second.uid})});assert.equal((await admin(users.first.uid,'repaired_name')).status,200);assert.equal((await read('usernames/mislinked')).data.fields.uid.stringValue,users.second.uid)})
 await check('assigned short/long accounts can post/comment and exact long mentions reach the correct UID',async()=>{
 assert.equal((await admin(users.first.uid,long)).status,200);assert.equal((await admin(users.second.uid,'a')).status,200)
 const post=await invoke('first',{action:'create_post',room:'services',title:'اختبار محلي',body:'مشاركة محلية للاختبار فقط.'});assert.equal(post.status,200);const postId=post.post?.id||post.id;assert.ok(postId,JSON.stringify(post))
 const comment=await invoke('second',{action:'create_comment',postId,body:'@'+long+' شكرا على توضيح المعلومة.'});assert.equal(comment.status,200)
 const messages=(await read('messages')).data.documents||[];assert.ok(messages.some(m=>m.fields.toUid?.stringValue===users.first.uid||m.fields.toUids?.arrayValue?.values?.some(v=>v.stringValue===users.first.uid)))
 })
 console.log(JSON.stringify({checks:count}))
}finally{setWriteHook(null);await e.cleanup()}
