// Isolated public-site acceptance. Emulator data only, HTTPS blocked in the browser.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawn}=require('node:child_process')
const {initializeTestEnvironment}=require('../node_modules/@firebase/rules-unit-testing'),{doc,setDoc}=require('../node_modules/firebase/firestore')
const root=path.resolve(__dirname,'..'),dist=process.env.RAFEEQ_QA_DIST||'/tmp/rafeeq-r234-dist',projectId='rafeeq-22196'
const features=['services','transit','worship','family','cards','products','ask']
let mode=0,env,server
const app={fbUrl:'https://example.test/facebook',igUrl:'javascript:alert(1)',landingTitle:'رفيق معاك في كل خطوة'}
async function configure(next){mode=next;await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'settings','cardTemplates'),{schemaVersion:1,templates:(await import(root+'/src/utils/cardsStudio.js')).STARTER_CARDS});await setDoc(doc(db,'settings','app'),{...app,...(mode===2?{landingShowPlans:false,landingShowFaq:false,landingShowSupport:false,landingShowMockups:false}:{})});await setDoc(doc(db,'settings','liveControl'),{schemaVersion:1,cards:mode===1?[{id:'services',state:'hidden'},{id:'products',state:'maintenance',maintenance:'صيانة تجريبية معزولة'}]:mode===2?features.map(id=>({id,state:'hidden'})):[],banner:{showOnSite:mode===1,text:'إشعار تجريبي معزول'}})})}
const steps=[{viewport:[1280,900]}],ev=(eval,wait=100)=>steps.push({eval,wait}),until=q=>ev(`(async()=>{for(let i=0;i<100;i++){if(${q})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Not ready: '+document.body.innerText.slice(0,600))})()`,100)
const widths=()=>ev(`(()=>{if(document.documentElement.scrollWidth>innerWidth+1)throw Error('Horizontal overflow '+innerWidth+'/'+document.documentElement.scrollWidth);return{viewport:innerWidth,noHorizontalOverflow:true}})()`)
const shot=name=>steps.push({shot:'/downloads/rafeeq-site-'+name+'.png'})
until(`document.querySelector('h1')?.textContent.includes('معاك')&&document.querySelectorAll('[role=tab]').length===7`)
ev(`(()=>{window.externalClicks=[];document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&!a.getAttribute('href').startsWith('#')){externalClicks.push(a.getAttribute('href'));e.preventDefault()}},true);if(getComputedStyle(document.querySelector('.rs-mobile-menu-toggle')).display!=='none')throw Error('Desktop menu visible');if(document.querySelector('a[href="javascript:alert(1)"]'))throw Error('Unsafe social');return{desktopNavigation:true,unsafeSocialFiltered:true}})()`)
widths();shot('desktop-light')
for(const id of ['services','transit','worship','family','cards','products','ai']){
 ev(`document.getElementById('feature-tab-${id}').click();true`)
 ev(`(()=>{const t=document.getElementById('feature-tab-${id}');if(t.getAttribute('aria-selected')!=='true'||document.getElementById('feature-panel').getAttribute('aria-labelledby')!==t.id)throw Error('Wrong feature ${id}');return{feature:'${id}',selected:true}})()`)
}
ev(`document.getElementById('feature-tab-ai').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));true`)
ev(`(()=>{if(document.activeElement.id!=='feature-tab-services'||document.getElementById('feature-tab-services').tabIndex!==0)throw Error('Home keyboard focus');document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));return true})()`)
ev(`(()=>{if(document.activeElement.id!=='feature-tab-transit')throw Error('RTL arrow focus');document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}));return true})()`)
ev(`(()=>{if(document.activeElement.id!=='feature-tab-ai')throw Error('End focus');document.getElementById('features').scrollIntoView();return{keyboardRovingTabs:true}})()`)
shot('desktop-feature')
ev(`(()=>{for(const b of document.querySelectorAll('#faq button')){b.click();if(b.getAttribute('aria-expanded')!=='true')b.click()}return true})()`)
// React updates are checked one interaction at a time, not in a single synchronous loop.
for(let i=0;i<6;i++){
 ev(`document.querySelectorAll('#faq button')[${i}].click();true`)
 ev(`(()=>{const b=document.querySelectorAll('#faq button')[${i}];if((b.getAttribute('aria-expanded')==='true')!==!document.getElementById(b.getAttribute('aria-controls')).hidden)throw Error('FAQ mismatch');return{faq:${i},controlledVisibility:true}})()`)
}
ev(`(()=>{const a=[...document.querySelectorAll('a[target=_blank]')].find(a=>a.querySelector('svg'));window.downloadOrigin=a;a.click();return true})()`)
until(`!!document.querySelector('[role=dialog][aria-labelledby=install-help-title]')`)
ev('true',450)
shot('install-help')
ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));true`)
ev(`(()=>{if(document.querySelector('[role=dialog]')||document.activeElement!==downloadOrigin)throw Error('Install-help Escape/focus');for(const a of document.querySelectorAll('footer a[target=_blank],footer a[href^="mailto:"]'))a.click();return{installHelpEscapeAndFocus:true,externalEffectsPrevented:true,clickTargets:externalClicks}})()`)
steps.push({viewport:[390,844]});ev(`scrollTo(0,0);true`);widths();shot('mobile-light')
ev(`document.querySelector('.rs-mobile-menu-toggle').click();true`)
ev(`(()=>{if(document.getElementById('site-mobile-nav').hidden)throw Error('Menu closed');document.querySelector('.rs-mobile-menu-toggle').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return true})()`)
ev(`(()=>{if(!document.getElementById('site-mobile-nav').hidden||document.activeElement!==document.querySelector('.rs-mobile-menu-toggle'))throw Error('Menu Escape/focus');document.querySelector('.rs-mobile-menu-toggle').click();return true})()`)
ev(`document.querySelector('#site-mobile-nav a[href="#features"]').click();true`)
ev(`(()=>{if(!document.getElementById('site-mobile-nav').hidden||document.activeElement.id!=='features')throw Error('Menu target/focus');document.querySelector('[aria-label="تغيير المظهر"]').click();return{mobileMenuEscapeAndAnchorFocus:true}})()`)
until(`document.documentElement.classList.contains('dark')`);widths();shot('mobile-dark-feature')
steps.push({viewport:[320,740]});ev(`scrollTo(0,0);true`);widths();shot('narrow-dark')
steps.push({viewport:[768,1024]});widths();shot('tablet-dark')
ev(`document.getElementById('pro').scrollIntoView();true`);shot('plans')
ev(`document.getElementById('faq').scrollIntoView();true`);shot('faq')
ev(`document.querySelector('footer').scrollIntoView();true`);shot('footer')
ev(`fetch('/qa/config?mode=1').then(r=>r.json())`,500)
until(`!document.getElementById('feature-tab-services')&&document.body.innerText.includes('إشعار تجريبي معزول')`)
ev(`document.getElementById('feature-tab-products').click();true`)
ev(`(()=>{if(!document.getElementById('feature-panel').innerText.includes('صيانة تجريبية معزولة')||document.querySelector('#feature-panel a[href="?directory=products"]'))throw Error('Maintenance bypass');return{hiddenAndMaintenanceStates:true}})()`)
ev(`document.getElementById('features').scrollIntoView();true`)
shot('maintenance')
ev(`fetch('/qa/config?mode=2').then(r=>r.json())`,300);steps.push({reload:true})
until(`!!document.querySelector('.rs-site')&&!document.getElementById('features')`)
ev(`(()=>{for(const id of ['features','pro','faq'])if(document.getElementById(id)||document.querySelector('a[href="#'+id+'"]'))throw Error('Hidden section/dead link '+id);if(document.querySelector('.rs-phone')||document.querySelector('footer a[href*="paypal"]'))throw Error('Hidden mockup/support');return{allFeaturesHiddenNoDeadLinks:true,optionalSectionsHidden:true}})()`)
widths();shot('all-hidden')
ev(`fetch('/qa/config?mode=3').then(r=>r.json())`,300);steps.push({reload:true})
until(`document.querySelectorAll('[role=tab]').length===7`)
ev(`(()=>{if(document.querySelector('a[href^="javascript:"]')||document.body.innerText.includes('الإصدار 9.9.9'))throw Error('Untrusted release accepted');return{invalidReleaseRejected:true}})()`)
steps.push({viewport:[390,844]})
for(const [route,name] of [['/?directory=products','products-directory'],['/?card=','cards-directory']]){
 ev(`location.assign('${route}');true`,600)
 until(`!!document.querySelector('h1')&&!document.querySelector('.rs-site')`);widths();ev('true',500);shot(name)
}
for(const [route,name] of [['/privacy.html','privacy'],['/delete-account.html','delete'],['/services/id-card','guide'],['/help','help']]){
 ev(`location.assign('${route}');true`,500)
 until(`!!document.querySelector('h1')`);widths();shot(name)
}

async function main(){
 env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync(root+'/firestore.rules','utf8')}});await configure(0)
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.xml':'application/xml'}
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1:8803');if(u.pathname==='/qa/config'){await configure(Number(u.searchParams.get('mode')));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({mode}));return}if(u.pathname==='/api/account'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({packageName:'eg.rafeeq.app',version:mode===3?'9.9.9':'2.10.8',build:300,apkUrl:mode===3?'javascript:alert(1)':'https://downloads.example.test/synthetic.apk'}));return}let file=path.join(dist,decodeURIComponent(u.pathname));if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!file.startsWith(dist)||!fs.existsSync(file))file=path.join(dist,'index.html');res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))}catch(error){res.statusCode=500;res.end('Isolated harness error');console.error(error)}})
 await new Promise(resolve=>server.listen(8803,'127.0.0.1',resolve))
 const urls=[...fs.readFileSync(dist+'/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname)
 for(const p of [...urls,'/privacy.html','/delete-account.html']){const r=await fetch('http://127.0.0.1:8803'+p);const html=await r.text();if(!r.ok||!html.includes('<html')||(p!=='/'&&!html.includes('<h1>')))throw Error('Public route failed '+p)}console.log('ROUTES',JSON.stringify({routesChecked:urls.length+2,allHtmlAndExpectedHeadings:true}))
  await new Promise((resolve,reject)=>{const run=spawn('node',[root+'/harness-local/cdp-driver.cjs','http://127.0.0.1:8803/','/downloads/rafeeq-site-final.png',JSON.stringify(steps)],{env:{...process.env,QA_BROWSER_ONLY:'1'},stdio:['ignore','pipe','pipe']});const deadline=setTimeout(()=>{run.kill();reject(Error('CDP timed out'))},110000);run.stdout.on('data',data=>process.stdout.write(data));run.stderr.on('data',data=>process.stderr.write(data));run.on('error',reject);run.on('exit',code=>{clearTimeout(deadline);code===0?resolve():reject(Error('CDP failed '+code))})})
 console.log('C1_PUBLIC_SITE_ACCEPTANCE_PASS')
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{server?.close();await env?.cleanup()})
