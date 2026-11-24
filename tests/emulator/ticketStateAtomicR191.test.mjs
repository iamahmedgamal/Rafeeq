import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,runTransaction,serverTimestamp} from 'firebase/firestore'
import {commitTicketState} from '../../src/admin/ticketState.js'
test('support state and audit roll back together under existing ticket permission',async()=>{
 const [host,port]=(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8085').split(':'),env=await initializeTestEnvironment({projectId:'rafeeq-ticket-state-r191',firestore:{host,port:Number(port),rules:fs.readFileSync('firestore.rules','utf8')}})
 try{const initial={status:'open',custom:{keep:true}};await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'admins','fixture@example.test'),{role:'admin',perms:{tickets:true}});await setDoc(doc(c.firestore(),'tickets','ticket'),initial)})
 const db=env.authenticatedContext('fixture',{email:'fixture@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore(),ref=doc(db,'tickets','ticket'),auditRef=doc(db,'auditLog','fixture'),args={ref,auditRef,field:'status',expected:'open',after:'closed',timestamp:serverTimestamp()}
 await assertFails(runTransaction(db,transaction=>commitTicketState({...args,transaction,actor:'wrong@example.test'})));assert.deepEqual((await getDoc(ref)).data(),initial)
 await runTransaction(db,transaction=>commitTicketState({...args,transaction,actor:'fixture@example.test'}));assert.equal((await getDoc(ref)).data().status,'closed');assert.deepEqual((await getDoc(ref)).data().custom,{keep:true});await assertFails(getDoc(auditRef));await env.withSecurityRulesDisabled(async context=>assert.equal((await getDoc(doc(context.firestore(),'auditLog','fixture'))).data().before,args.expected))
 }finally{await env.cleanup()}
})
