const fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process'),root=require('node:path').resolve(__dirname,'..'),base='http://127.0.0.1:8803'
const steps=[{viewport:[320,850]}],ev=(eval,wait=180)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<150;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready '+${JSON.stringify(q)}+' '+document.body.innerText.slice(0,1600))})()`,50)
ev(`window.__rfqDevSignIn('reporter@example.test','synthetic-emulator-1').then(()=>true)`,600)
until(`!!document.querySelector('[aria-label="اسم العرض عند إكمال الحساب"]')`)
ev(`if(document.querySelector('[aria-label="اسم المستخدم عند إكمال الحساب"]').value!=='x')throw Error('Short existing handle lost');true`)
steps.push({shot:'/downloads/rafeeq-r162-name320.png'})
ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('لاحق')||x.textContent.includes('بعدين'));if(!b)throw Error('No postpone');b.click();return true})()`)
ev(`if(document.querySelector('[aria-label="اسم العرض عند إكمال الحساب"]'))throw Error('not dismissed');true`)
steps.push({resetTransport:true});ev(`location.href='/?admin_preview=1&tab=community';true`,1000)
until(`!!document.querySelector('[aria-label="اسم العرض عند إكمال الحساب"]')`)
ev(`(()=>{const e=document.querySelector('[aria-label="اسم العرض عند إكمال الحساب"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'مي');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`)
ev(`document.querySelector('[aria-label="اسم العرض عند إكمال الحساب"]').closest('form').requestSubmit();true`,700)
until(`!document.querySelector('[aria-label="اسم العرض عند إكمال الحساب"]')`)
steps.push({resetTransport:true});ev(`location.href='/?admin_preview=1&tab=community&post=identity-post&comment=identity-comment';true`,1000)
until(`!!document.querySelector('#rfq-cmt-identity-comment')`)
ev(`document.querySelector('#rfq-cmt-identity-comment').scrollIntoView({block:'center'});true`)
ev(`(()=>{const c=document.querySelector('#rfq-cmt-identity-comment');const b=[...c.querySelectorAll('button')].find(b=>b.textContent.includes('@'));if(!b||b.getBoundingClientRect().width<140)throw Error('Identity squeezed');if(document.documentElement.scrollWidth>innerWidth)throw Error('Horizontal overflow');return {identityWidth:b.getBoundingClientRect().width,bodyWidth:innerWidth}})()`)
steps.push({shot:'/downloads/rafeeq-r162-comment320.png'})
ev(`document.documentElement.classList.add('dark');true`);steps.push({shot:'/downloads/rafeeq-r162-comment-dark320.png'})
steps.push({resetTransport:true});ev(`location.href='/?admin_preview=1&tab=profile';true`,1000)
until(`document.body.textContent.includes('تعديل')`)
ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تعديل');b.click();return true})()`)
until(`!!document.querySelector('[aria-label="اسم العرض في الملف الشخصي"]')`)
ev(`(()=>{const e=document.querySelector('[aria-label="اسم العرض في الملف الشخصي"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'   ');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`)
ev(`document.querySelector('[aria-label="اسم العرض في الملف الشخصي"]').closest('form').requestSubmit();true`)
ev(`if(!document.querySelector('[aria-label="اسم العرض في الملف الشخصي"]'))throw Error('Blank profile saved');true`)

;(async()=>{const seed=spawnSync('node',[root+'/harness-local/synthetic-fixtures.cjs'],{encoding:'utf8'});if(seed.status)throw Error(seed.stderr);const{initializeTestEnvironment}=require(root+'/node_modules/@firebase/rules-unit-testing'),{doc,setDoc,getDocs,collection}=require(root+'/node_modules/firebase/firestore'),env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085}});await env.withSecurityRulesDisabled(async c=>{const f=c.firestore(),rows=await getDocs(collection(f,'communityProfiles')),uid=rows.docs.find(d=>d.data().username==='reporter_t').id;
 await setDoc(doc(f,'admins','reporter@example.test'),{role:'editor',perms:{catalog:true}});await setDoc(doc(f,'communityProfiles',uid),{displayName:'',username:'x',points:0});await setDoc(doc(f,'usernames','x'),{uid});
 await setDoc(doc(f,'communityPosts','identity-post'),{uid,room:'general',title:'منشور تجربة مستقلة',body:'نص مستقل لاختبار الاسم',status:'active',createdAt:new Date(),authorName:'عضو تجربة'});
 await setDoc(doc(f,'communityPosts','identity-post','comments','identity-comment'),{uid:'other-synthetic',status:'active',body:'تعليق مستقل لتجربة وضوح الاسم واسم المستخدم',createdAt:new Date(),authorName:'مي',authorUsername:'member_'.repeat(9)+'a',authorIsPro:true,authorCustomTag:{label:'عضو مميز'},likesCount:2});
});await env.cleanup();const server=spawn('node',[root+'/harness-local/community-notification-r161-server.mjs'],{cwd:root,env:{...process.env,RAFEEQ_QA_DIST:'/tmp/rafeeq-r162-dist'},stdio:['ignore',fs.openSync('/tmp/r162-ui-server.log','w'),'inherit']});try{await new Promise(r=>setTimeout(r,600));const r=spawnSync('node',[root+'/harness-local/cdp-r158-netlog.cjs',base+'/?admin_preview=1&tab=community','/downloads/rafeeq-r162-final.png',JSON.stringify(steps)],{encoding:'utf8',timeout:110000,env:{...process.env,QA_BROWSER_ONLY:'1',SEED:"localStorage.setItem('tour_done','1');localStorage.setItem('rfq_push_asked','1');localStorage.setItem('rfq_tut_community','1');"}});fs.writeFileSync('/tmp/r162-ui-details.log',r.stdout+r.stderr);console.log(r.stdout.slice(-4500));if(r.status)throw Error(r.stderr)}finally{server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
