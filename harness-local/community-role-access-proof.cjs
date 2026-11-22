const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process')
const {initializeTestEnvironment}=require('../node_modules/@firebase/rules-unit-testing'),{doc,setDoc}=require('../node_modules/firebase/firestore')
const root=path.resolve(__dirname,'..'),steps=[{viewport:[1280,900]}]
const ev=(eval,wait=150)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<160;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready: '+document.body.innerText.slice(-900))})()`,100)
ev(`window.__rfqDevSignIn('staff2@example.test','synthetic-emulator-1').then(()=>true)`,600)
until(`!![...document.querySelectorAll('nav button')].find(b=>b.textContent.trim()==='المجتمع')`)
ev(`(()=>{[...document.querySelectorAll('nav button')].find(b=>b.textContent.trim()==='المجتمع').click();return true})()`,500)
until(`document.body.innerText.includes('بوست تجربة')&&!document.body.innerText.includes('بيانات المجتمع ما اتأكدتش')`)
ev(`(()=>{if(document.body.innerText.includes('البوستات (...)'))throw Error('Unloaded counts');return{stockCommunityModeratorReadsRetainedPosts:true,noSyntheticCommunityGrant:true}})()`)
ev(`(()=>{const title=[...document.querySelectorAll('p.font-bold.text-sm')].find(p=>p.textContent.trim()==='بوست تجربة');const b=[...(title?.closest('div.rounded-2xl')?.querySelectorAll('button')||[])].find(b=>b.textContent.includes('سجل التعليقات'));if(!b)throw Error('No target-post history');b.click();return true})()`,500)
until(`document.body.innerText.includes('تعليق محذوف محفوظ في السجل')`)
ev(`(()=>{const e=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.includes('تعليق محذوف محفوظ في السجل'));e.scrollIntoView({block:'center'});return{retainedDeletedCommentVisible:true}})()`)
steps.push({shot:'/downloads/rafeeq-community-stock-role-history.png'})
for(const email of ['limited@example.test','outsider@example.test']){
 ev(`window.__rfqDevSignIn('${email}','synthetic-emulator-1').then(()=>true)`,700)
 until(`!!document.querySelector('nav')&&![...document.querySelectorAll('nav button')].some(b=>b.textContent.trim()==='المجتمع')`)
 ev(`(()=>{if(document.body.innerText.includes('تعليق محذوف محفوظ في السجل'))throw Error('History stayed mounted after scope change');return{account:'${email}',noCommunityTabOrRetainedHistory:true}})()`)
}
steps.push({shot:'/downloads/rafeeq-community-support-denied.png'})
async function main(){
 const seed=spawnSync('node',[root+'/harness-local/synthetic-fixtures.cjs'],{encoding:'utf8'});if(seed.status)throw Error(seed.stderr)
 const env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync(root+'/firestore.rules','utf8')}})
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'admins','staff2@example.test'),{role:'community_mod',perms:{tickets:true,analytics:true}});await setDoc(doc(db,'admins','limited@example.test'),{role:'admin',perms:{tickets:true,analytics:true}});await setDoc(doc(db,'admins','outsider@example.test'),{role:'community_mod',perms:{tickets:true,analytics:true,community:false}})})
 const server=spawn('node',[root+'/harness-local/app-content-server.mjs'],{env:{...process.env,RAFEEQ_QA_DIST:'/tmp/rafeeq-c1-dist'},stdio:'ignore'})
 try{await new Promise(r=>setTimeout(r,650));const run=spawnSync('node',[root+'/harness-local/cdp-driver.cjs','http://127.0.0.1:8803/#admin','/downloads/rafeeq-community-role-final.png',JSON.stringify(steps)],{encoding:'utf8',timeout:65000});console.log(run.stdout);if(run.status)throw Error(run.stderr);console.log('COMMUNITY_ROLE_ACCESS_UI_PASS')}finally{server.kill();await env.cleanup()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
