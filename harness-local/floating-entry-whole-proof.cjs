const fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process'),root=require('node:path').resolve(__dirname,'..'),base='http://127.0.0.1:8803'
const steps=[{viewport:[390,844]}],ev=(eval,wait=180)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<160;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready '+document.body.innerText.slice(-500))})()`,40)
ev(`window.__rfqDevSignIn('staff2@example.test','synthetic-emulator-1').then(()=>true)`,700)
ev(`location.href='/?admin_preview=1&tab=home';true`,1000);until(`!!document.querySelector('#app-content')`)
for(const tab of ['home','products','services','schools','abroad','transit','family','bills','profile','cards','goals','community','inbox','suggest','vault','worship','emergency']){
 ev(`history.replaceState({rfqTab:'${tab}'},'');window.dispatchEvent(new PopStateEvent('popstate',{state:{rfqTab:'${tab}'}}));true`,600)
 until(`document.querySelector('#app-content')?.dataset.section==='${tab}'&&!document.querySelector('#app-content')?.textContent.includes('جاري تحميل القسم')`)
 ev(`(()=>{for(const b of document.querySelectorAll('[role=dialog] button'))if(b.textContent==='فهمت')b.click();return true})()`)
 if(['vault','worship','emergency'].includes(tab)){
  ev(`(()=>{if(document.querySelector('[data-testid="assistant-floating-entry"]'))throw Error('entry visible in excluded ${tab}');return{section:'${tab}',excludedEntryAbsent:true}})()`);continue
 }
 until(`!!document.querySelector('[data-testid="assistant-floating-entry"]')`)
 ev(`(()=>{const b=document.querySelector('[data-testid="assistant-floating-entry"]'),r=b.getBoundingClientRect();if(!b.textContent.includes('اسأل رفيق')||r.width<44||r.height<44||r.right>innerWidth||r.left<innerWidth/2||r.bottom>innerHeight-60||r.top<innerHeight/2)throw Error('named float bounds ${tab}');if(document.querySelector('header [data-testid="assistant-floating-entry"]')||document.documentElement.scrollWidth>innerWidth)throw Error('header or overflow ${tab}');b.focus();return true})()`)
 steps.push({key:'Enter'});until(`!!document.querySelector('[aria-label="مساعد رفيق"]')`)
 ev(`(()=>{const d=document.querySelector('[aria-label="مساعد رفيق"]'),r=d.getBoundingClientRect();if(r.width<innerWidth-20||r.height<innerHeight-2||document.querySelector('[data-testid="assistant-floating-entry"]'))throw Error('modal/fab duplicate ${tab} '+JSON.stringify({w:r.width,h:r.height,x:r.x,y:r.y,iw:innerWidth,ih:innerHeight,fab:!!document.querySelector('[data-testid=assistant-floating-entry]')}));if(getComputedStyle(document.body).overflow!=='hidden')throw Error('modal lock absent');return true})()`)
 steps.push({key:'Escape'})
 ev(`(()=>{if(document.querySelector('[aria-label="مساعد رفيق"]')||document.body.style.overflow==='hidden')throw Error('modal close leaked ${tab}');window.scrollTo(0,document.documentElement.scrollHeight);window.dispatchEvent(new Event('scroll'));return true})()`,50)
 ev(`(()=>{const b=document.querySelector('[data-testid="assistant-floating-entry"]');if(getComputedStyle(b).pointerEvents!=='none')throw Error('scroll captures ${tab}');return true})()`,700)
 ev(`(()=>{const b=document.querySelector('[data-testid="assistant-floating-entry"]');if(getComputedStyle(b).pointerEvents==='none')throw Error('entry did not return ${tab}');const controls=[...document.querySelectorAll('main button,main a,main input,main select')].filter(e=>e.getClientRects().length);if(document.querySelector('#app-content').dataset.section!=='${tab}')throw Error('route changed after close ${tab}');return{section:'${tab}',namedFloatKeyboardModalAndScroll:true,controlsVisible:controls.length,heading:document.querySelector('header h1')?.textContent,mainText:document.querySelector('main').innerText.slice(0,200)}})()`)
 if(['products','services','family','community'].includes(tab))steps.push({shot:`/downloads/rafeeq-r114-${tab}-390.png`})
}
// Known dense products control: user need not drag/discover a special hide action.
ev(`history.replaceState({rfqTab:'products'},'');window.dispatchEvent(new PopStateEvent('popstate',{state:{rfqTab:'products'}}));true`,600);until(`!!document.querySelector('input[type=search]')`)
for(const [width,height]of [[320,760],[390,844],[768,1024],[1440,1000]]){
 steps.push({viewport:[width,height]})
 ev(`(()=>{for(const b of document.querySelectorAll('[role=dialog] button'))if(b.textContent==='فهمت')b.click();const b=[...document.querySelectorAll('main button')].find(e=>e.textContent.includes('اقترح منتج'));if(!b)throw Error('suggest absent');b.scrollIntoView({block:'center'});return true})()`,800)
 ev(`(()=>{const b=[...document.querySelectorAll('main button')].find(e=>e.textContent.includes('اقترح منتج')),r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!b.contains(hit)||r.top<60||r.bottom>innerHeight-65||document.documentElement.scrollWidth>innerWidth)throw Error('ordinary scroll cannot reach suggest ${width}');return{width:${width},suggestUnobscuredAfterOrdinaryScroll:true}})()`)
 if(width===320)ev(`document.documentElement.classList.add('dark');true`)
 steps.push({shot:`/downloads/rafeeq-r114-products-${width}.png`})
 ev(`document.documentElement.classList.remove('dark');true`)
}
steps.push({viewport:[320,760]},{touchMode:true})
ev(`window.scrollTo(0,200);true`,800)
ev(`(()=>{const r=document.querySelector('[data-testid=assistant-floating-entry]').getBoundingClientRect();window.fabPoint={x:r.x+r.width/2,y:r.y+r.height/2};window.beforeTouch=scrollY;return true})()`)
steps.push({drag:[235,654,235,300],fast:true})
ev(`(()=>{if(scrollY<=beforeTouch||document.querySelector('[aria-label="مساعد رفيق"]'))throw Error('swipe across floating area trapped');return{ordinarySwipeAcrossFloatScrolls:true}})()`,700)
ev(`(()=>{const b=[...document.querySelectorAll('main button')].find(e=>e.textContent.includes('اقترح منتج'));b.scrollIntoView({block:'center'});return true})()`,800)
steps.push({tap:'اقترح منتج'});until(`!!document.querySelector('input[name=name]')`)
ev(`({normalTouchSuggestOpensForm:true})`)
steps.push({shot:'/downloads/rafeeq-r114-suggest-tap320.png'})

;(async()=>{const seed=spawnSync('node',[root+'/harness-local/synthetic-fixtures.cjs'],{encoding:'utf8'});if(seed.status)throw Error(seed.stderr);const server=spawn('node',[root+'/harness-local/app-content-server.mjs'],{cwd:root,env:{...process.env,RAFEEQ_QA_DIST:'/tmp/rafeeq-r114-dist'},stdio:['ignore',fs.openSync('/tmp/rafeeq-r114-server.log','w'),'inherit']});try{await new Promise(r=>setTimeout(r,600));const r=spawnSync('node',[root+'/harness-local/cdp-driver.cjs',base+'/#admin','/downloads/rafeeq-r114-final.png',JSON.stringify(steps)],{encoding:'utf8',timeout:240000,env:{...process.env,QA_BROWSER_ONLY:'1',SEED:"localStorage.setItem('tour_done','1');localStorage.setItem('rfq_push_asked','1');for(const k of ['products','services','transit','family','schools','abroad','bills'])localStorage.setItem('rfq_tut_'+k,'1');"}});fs.writeFileSync('/tmp/rafeeq-r114-ui.log',r.stdout+r.stderr);console.log(r.stdout.slice(-6000));if(r.status)throw Error(r.stderr)}finally{server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
