import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,runTransaction,serverTimestamp} from 'firebase/firestore'
import {commitSettingsPatch,settingsFieldSnapshot} from '../../src/admin/settingsPatch.js'
test('general settings patch rolls back on audit denial and preserves siblings',async()=>{
 const [host,port]=(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8085').split(':'),env=await initializeTestEnvironment({projectId:'rafeeq-settings-patch-r187',firestore:{host,port:Number(port),rules:fs.readFileSync('firestore.rules','utf8')}})
 try{const initial={vaultAlertDays:[30,1],custom:{keep:true}};await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'admins','fixture@example.test'),{role:'superadmin'});await setDoc(doc(c.firestore(),'settings','app'),initial)})
 const db=env.authenticatedContext('fixture',{email:'fixture@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore(),ref=doc(db,'settings','app'),auditRef=doc(db,'auditLog','fixture'),args={ref,auditRef,expected:settingsFieldSnapshot(initial,['vaultAlertDays']),after:{vaultAlertDays:[7,0]},section:'synthetic',timestamp:serverTimestamp()}
 await assertFails(runTransaction(db,transaction=>commitSettingsPatch({...args,transaction,actor:'wrong@example.test'})));assert.deepEqual((await getDoc(ref)).data(),initial)
 await runTransaction(db,transaction=>commitSettingsPatch({...args,transaction,actor:'fixture@example.test'}));assert.deepEqual((await getDoc(ref)).data(),{vaultAlertDays:[7,0],custom:{keep:true}});assert.deepEqual((await getDoc(auditRef)).data().before,args.expected)
 }finally{await env.cleanup()}
})
