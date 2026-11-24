import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,runTransaction,serverTimestamp} from 'firebase/firestore'
import {commitStaffChange,staffDraft} from '../../src/admin/staffEditor.js'
test('staff edit and exact audit commit together, with existing role rules unchanged',async()=>{
 const [host,port]=(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8085').split(':'),env=await initializeTestEnvironment({projectId:'rafeeq-staff-r215',firestore:{host,port:Number(port),rules:fs.readFileSync('firestore.rules','utf8')}})
 try{
  const before={role:'admin',perms:{tickets:true,legacy:true}},actor={email:'super@example.test',role:'superadmin'}
  await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'admins',actor.email),{role:'superadmin'});await setDoc(doc(db,'admins','target@example.test'),before)})
  const db=env.authenticatedContext('super',{email:actor.email,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore(),ref=doc(db,'admins','target@example.test'),auditRef=doc(db,'auditLog','fixture'),after=staffDraft({email:ref.id,role:'moderator',perms:{tickets:true}},before,actor).after
  await assertFails(runTransaction(db,transaction=>commitStaffChange({transaction,ref,auditRef,expected:before,after,actor:{...actor,email:'wrong@example.test'},timestamp:serverTimestamp()})))
  assert.deepEqual((await getDoc(ref)).data(),before)
  await runTransaction(db,transaction=>commitStaffChange({transaction,ref,auditRef,expected:before,after,actor,timestamp:serverTimestamp()}))
  assert.deepEqual((await getDoc(ref)).data(),after);assert.equal((await getDoc(auditRef)).data().target,ref.id)
 }finally{await env.cleanup()}
})
