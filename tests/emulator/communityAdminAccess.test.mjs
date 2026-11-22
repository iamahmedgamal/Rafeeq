import test from 'node:test'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {collection,doc,getDoc,getDocs,setDoc,query,where,updateDoc} from 'firebase/firestore'
const [host,port]=(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8085').split(':')
const env=await initializeTestEnvironment({projectId:'rafeeq-community-access-test',firestore:{host,port:Number(port),rules:fs.readFileSync('firestore.rules','utf8')}})
const context=(uid,claims={})=>env.authenticatedContext(uid,{email:uid+'@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'},...claims}).firestore()
await env.withSecurityRulesDisabled(async c=>{
 const db=c.firestore()
 for(const [id,role,perms] of [['cmod','community_mod',{tickets:true,analytics:true}],['support','admin',{tickets:true,analytics:true}],['denied','community_mod',{tickets:true,community:false}],['editor','admin',{catalog:true}],['no-ticket','community_mod',{}],['explicit','admin',{community:true,tickets:true}]])await setDoc(doc(db,'admins',id+'@example.test'),{role,perms})
 for(const status of ['active','hold','hidden','deleted']){
  await setDoc(doc(db,'communityPosts','access-'+status),{uid:'author',status,body:'Synthetic '+status})
  await setDoc(doc(db,'communityPosts','access-'+status,'comments','deleted'),{uid:'author',status:'deleted',body:'Synthetic retained comment'})
 }
 await setDoc(doc(db,'paymentRequests','private-access'),{uid:'other'})
 await setDoc(doc(db,'pointsLedger','private-access'),{uid:'other'})
})
test('stock explicitly assigned community moderator can list retained posts and comments',async()=>{
 for(const uid of ['cmod','explicit']){
  const db=context(uid)
  await assertSucceeds(getDocs(collection(db,'communityPosts')))
  for(const status of ['active','hold','hidden','deleted'])await assertSucceeds(getDoc(doc(db,'communityPosts','access-'+status,'comments','deleted')))
 }
})
test('support-only and unrelated roles do not inherit deleted-history access',async()=>{
 for(const uid of ['support','editor','denied','no-ticket','ordinary']){
  const db=context(uid)
  await assertFails(getDocs(collection(db,'communityPosts')))
  await assertFails(getDoc(doc(db,'communityPosts','access-deleted')))
  await assertFails(getDoc(doc(db,'communityPosts','access-active','comments','deleted')))
  await assertSucceeds(getDocs(query(collection(db,'communityPosts'),where('status','==','active'))))
 }
})
test('role compatibility adds no direct writes, payment access, ledger access or unverified-account access',async()=>{
 const db=context('cmod')
 await assertFails(updateDoc(doc(db,'communityPosts','access-active'),{status:'deleted'}))
 await assertFails(getDoc(doc(db,'paymentRequests','private-access')))
 await assertFails(getDoc(doc(db,'pointsLedger','private-access')))
 await assertFails(getDocs(collection(context('cmod',{email_verified:false}),'communityPosts')))
})
test.after(()=>env.cleanup())
