import assert from 'node:assert/strict'
import {provision,users,env,doc,setDoc,read} from './selected-api-env.mjs'
import {createRequire} from 'node:module'
import {captureDirectMessage,writeDirectMessage} from '../src/admin/userDirectMessage.js'
const require=createRequire(import.meta.url),{runTransaction,collection,getDocs}=require('../node_modules/firebase/firestore')
await provision('staff');const e=await env()
try{
 await e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'admins',users.staff.email),{role:'editor',perms:{outbound:true}}))
 const db=e.authenticatedContext(users.staff.uid,{email:users.staff.email,email_verified:true}).firestore(),message=captureDirectMessage({uid:'fictional',body:'Fictional message'}),messageRef=doc(collection(db,'messages')),auditRef=doc(collection(db,'auditLog')),write=actor=>runTransaction(db,t=>{writeDirectMessage({transaction:t,messageRef,auditRef,message,actor,timestamp:123});return Promise.resolve()})
 await assert.rejects(write('wrong-actor@example.test'))
 assert.equal((await read('messages')).data.documents?.length||0,0);assert.equal((await read('auditLog')).data.documents?.length||0,0)
 await write(users.staff.email);assert.equal((await read('messages')).data.documents.length,1);assert.equal((await read('auditLog')).data.documents.length,1)
 await e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'admins',users.staff.email),{role:'editor',perms:{tickets:true}}))
 await assert.rejects(runTransaction(db,t=>{writeDirectMessage({transaction:t,messageRef:doc(collection(db,'messages')),auditRef:doc(collection(db,'auditLog')),message,actor:users.staff.email,timestamp:124});return Promise.resolve()}));assert.equal((await read('messages')).data.documents.length,1)
 console.log('DIRECT_MESSAGE_REAL_RULES_ATOMIC_DENIAL_VALID_SAVE_PERMISSION_PASS')
}finally{await e.cleanup()}
