import assert from 'node:assert/strict'
import {env,doc,setDoc,provision,invoke,read} from './rewards-r165-env.mjs'
import {fromFsDoc} from '../server/_firebaseAdmin.js'
const owner='rafeeqapp.eg@gmail.com';await provision(owner);await provision('synthetic-nonowner');const e=await env(),value={title:'Synthetic reward',titleEn:'',kind:'theme',target:'royal_gold',cost:20,days:7,stock:0,perUser:1,minXp:0,enabled:false}
try{
 await e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'communityProfiles','synthetic-grant-target'),{displayName:'عضو تجربة',username:'synthetic_target'}))
 const first=await invoke(owner,{action:'points_catalog_save',id:'synthetic-r165',value,expectedRevision:null});assert.equal(first.status,200)
 const listed=await invoke(owner,{action:'points_catalog_list'}),row=listed.rows.find(x=>x.id==='synthetic-r165');assert.ok(row.revision)
 await e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rewardsCatalog','synthetic-r165'),{...value,title:'Concurrent synthetic edit',redeemed:9,custom:{keep:true},updatedAt:new Date().toISOString()}))
 assert.equal((await invoke(owner,{action:'points_catalog_save',id:row.id,expectedRevision:row.revision,value:{...value,title:'Stale overwrite'}})).status,409)
 const current=(await invoke(owner,{action:'points_catalog_list'})).rows.find(x=>x.id===row.id)
 assert.equal((await invoke(owner,{action:'points_catalog_save',id:row.id,expectedRevision:current.revision,value:{...value,title:'Reviewed synthetic correction'}})).status,200)
 const after=fromFsDoc((await read('rewardsCatalog/'+row.id)).data);assert.equal(after.redeemed,9);assert.equal(after.custom.keep,true)
 assert.equal((await invoke(owner,{action:'points_catalog_save',id:row.id,expectedRevision:null,value})).status,409)
 assert.equal((await invoke('synthetic-nonowner',{action:'points_catalog_save',id:row.id,expectedRevision:null,value})).status,403)
 assert.equal((await invoke(owner,{action:'points_catalog_grant',uid:'synthetic-grant-target',kind:'avatar',target:'av_vip_1',days:7})).status,200)
 assert.equal((await invoke(owner,{action:'points_catalog_grant',uid:'missing-synthetic-target',kind:'avatar',target:'av_vip_1',days:7})).status,404)
 console.log('REWARDS_API_PASS stale baseline blocked, current revision saved, count/unknown fields retained, duplicate creation blocked, ordinary user denied')
}finally{await e.cleanup()}
