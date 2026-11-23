import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,getDoc,setDoc,runTransaction,serverTimestamp} from 'firebase/firestore'
import {commitServiceChange} from '../../src/admin/serviceHistory.js'
const env=await initializeTestEnvironment({projectId:'service-history-r158-test',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync('firestore.rules','utf8')}})
test('service history atomic save/delete/restore, permissions, stale source and races',async()=>{
 try{
 const db=env.authenticatedContext('staff',{email:'history@example.test',email_verified:true}).firestore(),other=env.authenticatedContext('other',{email:'ordinary@example.test',email_verified:true}).firestore()
 await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'admins','history@example.test'),{role:'editor',perms:{services:true}});await setDoc(doc(c.firestore(),'services','fixture'),{name:'before',sentinel:{retained:true}})})
 const ref=doc(db,'services','fixture'),before=(await getDoc(ref)).data();let serial=0
 const commit=(expected,after,extra={})=>{const n=++serial;return runTransaction(db,transaction=>commitServiceChange({transaction,currentRef:ref,versionRef:doc(db,'serviceVersions','v'+n),auditRef:doc(db,'auditLog','a'+n),expected,after,actor:'history@example.test',timestamp:serverTimestamp(),action:'save',...extra}))}
 const after={...before,name:'after'};await commit(before,after)
 const source=(await getDoc(doc(db,'serviceVersions','v1'))).data();assert.deepEqual(source.before,before);assert.deepEqual(source.after,after)
 await assertFails(getDoc(doc(other,'serviceVersions','v1')))
 await assert.rejects(commit(before,{name:'stale'}));assert.equal((await getDoc(ref)).data().name,'after')
 // An unauthorized caller cannot change service/history. This is not an injected audit-write fault.
 const badDb=env.authenticatedContext('bad',{email:'bad@example.test',email_verified:true}).firestore()
 await assertFails(runTransaction(badDb,transaction=>commitServiceChange({transaction,currentRef:doc(badDb,'services','fixture'),versionRef:doc(badDb,'serviceVersions','denied'),auditRef:doc(badDb,'auditLog','denied'),expected:after,after:{name:'not written'},action:'save',actor:'bad',timestamp:serverTimestamp()})))
 assert.equal((await getDoc(ref)).data().name,'after');assert.equal((await getDoc(doc(db,'serviceVersions','denied'))).exists(),false)
  // Real audit-write denial: rules permit create but deny update of an existing audit row.
 await env.withSecurityRulesDisabled(async c=>setDoc(doc(c.firestore(),'auditLog','existing'),{sentinel:true}))
 await assertFails(commit(after,{name:'audit denial'},{auditRef:doc(db,'auditLog','existing'),versionRef:doc(db,'serviceVersions','audit-denied')}))
 assert.deepEqual((await getDoc(ref)).data(),after);assert.equal((await getDoc(doc(db,'serviceVersions','audit-denied'))).exists(),false)
 const races=await Promise.allSettled([commit(after,{...after,name:'raceA'}),commit(after,{...after,name:'raceB'})]);assert.equal(races.filter(x=>x.status==='fulfilled').length,1)
 let live=(await getDoc(ref)).data();await commit(live,null,{action:'delete'});assert.equal((await getDoc(ref)).exists(),false)
 await commit(null,before,{action:'restore',restoreSourceRef:doc(db,'serviceVersions','v1'),restoreSource:source});assert.deepEqual((await getDoc(ref)).data(),before)
 await setDoc(doc(db,'serviceVersions','v1'),{...source,before:{name:'changed source'}})
 await assert.rejects(commit(before,after,{action:'restore',restoreSourceRef:doc(db,'serviceVersions','v1'),restoreSource:source}));assert.deepEqual((await getDoc(ref)).data(),before)
 }finally{await env.cleanup()}
})
