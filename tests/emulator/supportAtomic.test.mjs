import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, updateDoc, writeBatch, serverTimestamp, deleteField } from 'firebase/firestore'

test('support owner receipts and atomic replies under the narrow approved local rule',async t=>{
 const env=await initializeTestEnvironment({projectId:'rafeeq-support-atomic-local',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync('firestore.rules','utf8')}})
 try {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async c=>{for(const [id,status] of [['active','answered'],['closed','closed'],['receipt','answered'],['closed-receipt','closed'],['locked-negative','closed']])await setDoc(doc(c.firestore(),'tickets',id),{uid:'qa-owner',status,lastBy:'staff',unreadUser:true,text:'Initial fixture'})})
  const own=env.authenticatedContext('qa-owner').firestore(),other=env.authenticatedContext('qa-other').firestore(),anon=env.unauthenticatedContext().firestore()
  const reply=(db,id)=>{const batch=writeBatch(db);batch.set(doc(db,'tickets',id,'thread','attempt'),{by:'user',text:'Local reply',ts:serverTimestamp()});batch.update(doc(db,'tickets',id),{status:'open',lastBy:'user',updatedAt:serverTimestamp()});return batch.commit()}
  await t.test('active owner saves both reply pieces',async()=>{
   await assertSucceeds(reply(own,'active'))
   assert.equal((await getDoc(doc(own,'tickets','active'))).data().status,'open')
   assert.equal((await getDoc(doc(own,'tickets','active','thread','attempt'))).data().text,'Local reply')
  })
  await t.test('closed ticket rejects the entire reply without a partial message or reopening',async()=>{
   await assertFails(reply(own,'closed'))
   assert.equal((await getDoc(doc(own,'tickets','closed'))).data().status,'closed')
   assert.equal((await getDoc(doc(own,'tickets','closed','thread','attempt'))).exists(),false)
  })
  await t.test('unrelated and unauthenticated actors cannot acknowledge a ticket',async()=>{
   await assertFails(reply(other,'receipt'))
   await assertFails(getDoc(doc(other,'tickets','receipt')))
   await assertFails(getDoc(doc(other,'tickets','active','thread','attempt')))
   await assertFails(updateDoc(doc(other,'tickets','receipt'),{unreadUser:false}))
   await assertFails(updateDoc(doc(anon,'tickets','receipt'),{unreadUser:false}))
  })
  for(const id of ['receipt','closed-receipt'])await t.test(`${id}: owner acknowledges true to false and nothing else changes`,async()=>{
   const ref=doc(own,'tickets',id),before=(await getDoc(ref)).data()
   await assertSucceeds(updateDoc(ref,{unreadUser:false}))
   assert.deepEqual((await getDoc(ref)).data(),{...before,unreadUser:false})
  })
  await t.test('closed receipt branch rejects every unrelated mutation',async()=>{
   const ref=doc(own,'tickets','locked-negative')
   for(const extra of [{status:'open'},{lastBy:'user'},{updatedAt:serverTimestamp()},{text:'Changed'},{uid:'qa-other'},{newField:true},{text:deleteField()}])await assertFails(updateDoc(ref,{unreadUser:false,...extra}))
   assert.deepEqual((await getDoc(ref)).data(),{uid:'qa-owner',status:'closed',lastBy:'staff',unreadUser:true,text:'Initial fixture'})
  })
  await t.test('receipt is a boolean acknowledgement, not deletion, reversal or an extra write grant',async()=>{
   const ref=doc(own,'tickets','closed-receipt')
   await assertFails(updateDoc(ref,{unreadUser:true}))
   await assertFails(updateDoc(ref,{unreadUser:false}))
   await assertFails(updateDoc(ref,{unreadUser:deleteField()}))
   for(const value of ['false',0,null])await assertFails(updateDoc(doc(own,'tickets','locked-negative'),{unreadUser:value}))
   await assertFails(setDoc(doc(own,'tickets','closed-receipt','thread','new-message'),{by:'user',text:'Still closed',ts:serverTimestamp()}))
  })
 }finally{await env.cleanup()}
})
