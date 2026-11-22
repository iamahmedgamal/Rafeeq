const { initializeTestEnvironment, assertFails } = require('/downloads/rafeeq-v2.10/node_modules/@firebase/rules-unit-testing')
const { doc, setDoc, updateDoc } = require('/downloads/rafeeq-v2.10/node_modules/firebase/firestore')
const fs=require('fs')
;(async()=>{
const env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync('/downloads/rafeeq-v2.10/firestore.rules','utf8')}})
await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'transitRoutes','rt1'),{name:'x',fare:'10 ج'})})
const u=env.authenticatedContext('u1',{email:'reporter@example.test',email_verified:true}).firestore()
const a=env.unauthenticatedContext().firestore()
const R=[]
const t=async(n,p)=>{try{await assertFails(p);R.push('PASS denied: '+n)}catch(e){R.push('FAIL: '+n)}}
await t('user create route with fareReview',setDoc(doc(u,'transitRoutes','n1'),{name:'x',fare:'12 ج',fareReview:{fare:'12 ج',evidence:'e',verifiedAt:'2026'}}))
await t('user create route plain',setDoc(doc(u,'transitRoutes','n2'),{name:'x'}))
await t('user update route fare',updateDoc(doc(u,'transitRoutes','rt1'),{fare:'99 ج'}))
await t('user update route fareReview',updateDoc(doc(u,'transitRoutes','rt1'),{fareReview:{fare:'10 ج'}}))
await t('anon update route',updateDoc(doc(a,'transitRoutes','rt1'),{fare:'1'}))
await t('user create report directly',setDoc(doc(u,'transitReports','r1'),{routeId:'rt1',reason:'fare_change'}))
console.log(R.join('\n'));await env.cleanup()})()
