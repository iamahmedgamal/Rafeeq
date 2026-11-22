const { initializeTestEnvironment } = require('/downloads/rafeeq-successor/node_modules/@firebase/rules-unit-testing')
const { doc, setDoc } = require('/downloads/rafeeq-successor/node_modules/firebase/firestore')
const fs=require('fs'),AUTH='127.0.0.1:9099',P='rafeeq-22196'
const mk=async e=>{const j=await (await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e,password:'synthetic-emulator-1',returnSecureToken:true})})).json()
await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/projects/${P}/accounts:update`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({localId:j.localId,emailVerified:true})});return j.localId}
;(async()=>{const ru=await mk('reporter@example.test');const su=await mk('staff2@example.test');await mk('limited@example.test');const ou=await mk('outsider@example.test')
const env=await initializeTestEnvironment({projectId:P,firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync('/downloads/rafeeq-successor/firestore.rules','utf8')}})
await env.withSecurityRulesDisabled(async c=>{const f=c.firestore(); await setDoc(doc(f,'communityProfiles',su),{displayName:'موظف تجربة',username:'staff_t',points:0});await setDoc(doc(f,'communityProfiles',ou),{displayName:'قارئ تجربة',username:'outsider_t',points:0})
await setDoc(doc(f,'admins','staff2@example.test'),{role:'editor',perms:{catalog:true,settings:true,tickets:true,community:true,outbound:true,analytics:true,services:true,ai:true}})
await setDoc(doc(f,'communityProfiles',ru),{displayName:'Reporter',username:'reporter_t',points:0})
await setDoc(doc(f,'tickets','tk1'),{name:'مستخدم تجربة',email:'reporter@example.test',uid:ru,status:'open',subject:'سؤال تجربة',lastMsg:'محتاج مساعدة',text:'محتاج مساعدة',ts:new Date(),escalated:false})
await setDoc(doc(f,'tickets','tk1','thread','m1'),{by:'user',text:'محتاج مساعدة',ts:new Date()})
await setDoc(doc(f,'communityPosts','p1'),{uid:ru,authorName:'مستخدم تجربة',authorUsername:'reporter_t',room:'general',title:'بوست تجربة',body:'نص بوست تجربة للمراجعة',status:'hidden',pinned:false,locked:false,createdAt:new Date(),updatedAt:new Date(),likes:0,comments:0})
await setDoc(doc(f,'admins','limited@example.test'),{role:'editor',perms:{catalog:true}});
await setDoc(doc(f,'communityPosts','p1','comments','c-active'),{uid:ru,authorName:'مشارك تجربة',body:'تعليق منشور للتجربة',status:'active',createdAt:new Date()});
await setDoc(doc(f,'communityPosts','p1','comments','c-deleted'),{uid:ru,authorName:'مشارك تجربة',body:'تعليق محذوف محفوظ في السجل',status:'deleted',deletedByUser:true,createdAt:new Date()});
await setDoc(doc(f,'communityPosts','pself'),{uid:ru,authorName:'مستخدم تجربة',title:'منشور حذف المستخدم',body:'نص محفوظ بعد الحذف',status:'active',createdAt:new Date()});
await setDoc(doc(f,'communityReports','r1'),{postId:'p1',targetType:'post',reason:'spam',preview:'بلاغ تجربة',status:'open',ts:new Date()});
for(let j=0;j<50;j++)await setDoc(doc(f,'communityPosts','p1','comments','oldc'+j),{uid:ru,authorName:'مشارك سابق',body:'تعليق أرشيفي '+j,status:'deleted',createdAt:new Date(Date.now()-86400000-j*1000)});
for(let i=0;i<80;i++)await setDoc(doc(f,'communityPosts','older'+i),{uid:ru,authorName:'مشارك قديم',title:'منشور أقدم '+i,body:'نص أرشيفي',status:i===79?'deleted':'active',createdAt:new Date(Date.now()-86400000-i*1000)});
const {STARTER_CARDS}=await import('/downloads/rafeeq-successor/src/utils/cardsStudio.js'); await setDoc(doc(f,'settings','cardTemplates'),{schemaVersion:1,templates:STARTER_CARDS}); const n=new Date()
await setDoc(doc(f,'transitRoutes','rt1'),{name:'ميكروباص تجربة',mode:'microbus',provider:'ميكروباص',serviceClass:'',lineNo:'',description:'',origin:'المنيب',destination:'العتبة',stops:['المنيب','الجيزة'],fare:'10 ج',schedule:'',status:'unconfirmed',version:1,confirmCount:0,reportCount:0,history:[],createdBy:'seed',createdAt:n,updatedAt:n})})
await env.cleanup();console.log('seeded rt')})()
