const {initializeTestEnvironment}=require('/downloads/rafeeq-successor/node_modules/@firebase/rules-unit-testing')
const {doc,setDoc,getDocs,collection}=require('/downloads/rafeeq-successor/node_modules/firebase/firestore')
;(async()=>{const env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085}})
await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();const p=await getDocs(collection(db,'communityProfiles'));for(const u of p.docs){await setDoc(doc(db,'users',u.id),{name:u.data().displayName,email:u.data().username==='reporter_t'?'reporter@example.test':'fixture-'+u.id+'@example.test',device:u.data().username==='reporter_t'?'Synthetic Pixel QA':'Synthetic desktop',provider:'password',firstSeen:new Date('2026-11-01T10:00:00Z'),lastSeen:new Date(),platform:'android',appVersion:'2.10.7'})
if(u.data().username==='reporter_t')await setDoc(doc(db,'communityProfiles',u.id),{customTag:{label:'مساعد تجربة',bg:'#123456',text:'#ABCDEF'}},{merge:true})}
});await env.cleanup();console.log('seeded synthetic users')})()
