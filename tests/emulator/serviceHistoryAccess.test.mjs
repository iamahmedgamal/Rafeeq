import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,collection,getDocs} from 'firebase/firestore'
const candidate=fs.readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')
const host=process.env.FIRESTORE_EMULATOR_HOST
if(!/^127\.0\.0\.1:\d+$/.test(host||''))throw Error('Local emulator required')
const [hostname,port]=host.split(':')
const env=await initializeTestEnvironment({projectId:'rafeeq-private-history-proposal',firestore:{host:hostname,port:Number(port),rules:candidate}})
const user=(id,email=id+'@example.test')=>env.authenticatedContext(id,{email,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore()
try{
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const[id,perms,role]of [['service',{services:true},'editor'],['catalog',{catalog:true},'editor'],['tickets',{tickets:true},'editor'],['settings',{settings:true},'editor'],['super',{},'superadmin']])await setDoc(doc(db,'admins',id+'@example.test'),{role,perms});await setDoc(doc(db,'serviceVersions','synthetic'),{serviceId:'fixture',by:'synthetic-reviewer@example.test',snapshot:{name:'Synthetic service'}})})
 const denied=[env.unauthenticatedContext().firestore(),env.authenticatedContext('anon',{firebase:{sign_in_provider:'anonymous'}}).firestore(),user('member'),user('catalog'),user('tickets'),user('settings')]
 for(const db of denied){await assertFails(getDoc(doc(db,'serviceVersions','synthetic')));await assertFails(getDocs(collection(db,'serviceVersions')));await assertFails(setDoc(doc(db,'serviceVersions','new'),{serviceId:'fixture'}))}
 for(const db of[user('service'),user('super'),user('owner','iamahmedgamal.ag@gmail.com')]){await assertSucceeds(getDoc(doc(db,'serviceVersions','synthetic')));await assertSucceeds(getDocs(collection(db,'serviceVersions')));await assertSucceeds(setDoc(doc(db,'serviceVersions','new'),{serviceId:'fixture'}))}
 // Public service guide reads remain unchanged by the proposed one-line boundary.
 await assertSucceeds(getDocs(collection(env.unauthenticatedContext().firestore(),'services')))
 console.log(JSON.stringify({liveMutation:false,deniedReaderClasses:6,allowedReaderClasses:3,checks:28,source:'checked-in approved minimal rule',publicServiceReadsPreserved:true,existingWriteAudiencePreserved:true}))
}finally{await env.cleanup()}
