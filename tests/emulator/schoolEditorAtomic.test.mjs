import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,getDoc,setDoc,runTransaction,serverTimestamp} from 'firebase/firestore'
import {commitSchoolEdit} from '../../src/admin/schoolEditor.js'
const env=await initializeTestEnvironment({projectId:'school-editor-r159-test',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync('firestore.rules','utf8')}})
test('school edit atomic audit failure, stale state, role boundary and create',async()=>{try{
 const db=env.authenticatedContext('staff',{email:'school@example.test',email_verified:true}).firestore(),other=env.authenticatedContext('ordinary',{email:'ordinary@example.test',email_verified:true}).firestore()
 const before={name:'LOCAL original',custom:{keep:true}},after={...before,name:'LOCAL updated'}
 await env.withSecurityRulesDisabled(async c=>{const f=c.firestore();await setDoc(doc(f,'admins','school@example.test'),{role:'editor',perms:{catalog:true}});await setDoc(doc(f,'schoolsCatalog','fixture'),before);await setDoc(doc(f,'auditLog','existing'),{keep:true})})
 let n=0;const save=(client,expected,value,audit='audit'+(++n),id='fixture')=>runTransaction(client,transaction=>commitSchoolEdit({transaction,ref:doc(client,'schoolsCatalog',id),auditRef:doc(client,'auditLog',audit),expected,after:value,actor:'school@example.test',timestamp:serverTimestamp()}))
 await save(db,before,after);assert.deepEqual((await getDoc(doc(db,'schoolsCatalog','fixture'))).data(),after)
 await assert.rejects(save(db,before,{name:'stale'}));await assertFails(save(other,after,{name:'denied'}));await assertFails(save(db,after,{name:'audit denied'},'existing'));assert.deepEqual((await getDoc(doc(db,'schoolsCatalog','fixture'))).data(),after)
 await save(db,null,{name:'LOCAL new'},undefined,'new-fixture');assert.equal((await getDoc(doc(db,'schoolsCatalog','new-fixture'))).data().name,'LOCAL new')
 await env.withSecurityRulesDisabled(async c=>{assert.deepEqual((await getDoc(doc(c.firestore(),'auditLog','audit1'))).data().before,before);assert.equal((await getDoc(doc(c.firestore(),'auditLog','existing'))).data().keep,true)})
 }finally{await env.cleanup()}})
