// Synthetic fixtures only. The pilot is server-only. Auth and staff do not permit direct reads or writes.
import test, { after } from 'node:test'
import fs from 'node:fs'
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore'
const rules = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const env = await initializeTestEnvironment({projectId:'demo-train-crowd',firestore:{rules,host:'127.0.0.1',port:Number(process.env.FIRESTORE_EMULATOR_PORT||8085)}})
const tok = email => ({ email, email_verified:true, firebase:{sign_in_provider:'google.com'} })
const member=env.authenticatedContext('fixture-member',tok('member@example.test')).firestore()
const staff=env.authenticatedContext('fixture-admin',tok('admin@example.test')).firestore()
const anon=env.unauthenticatedContext().firestore()
const collections=['trainCrowdStates','trainCrowdRate','trainCrowdBudget']
await env.withSecurityRulesDisabled(async ctx=>{
 const db=ctx.firestore()
 await setDoc(doc(db,'ownerGrants','admin@example.test'),{active:true})
 for(const c of collections) await setDoc(doc(db,c,'synthetic'),{expiresAt:123,fixture:true})
})
for(const coll of collections){
 test(coll+' denies even verified member and owner browser access',async()=>{
  for(const db of [member,staff,anon]){
   await assertFails(getDoc(doc(db,coll,'synthetic')))
   await assertFails(getDocs(collection(db,coll)))
   await assertFails(setDoc(doc(db,coll,'synthetic'),{fixture:false}))
   await assertFails(setDoc(doc(db,coll,'new'),{fixture:true}))
   await assertFails(deleteDoc(doc(db,coll,'synthetic')))
  }
 })
}
after(()=>env.cleanup())
