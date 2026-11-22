const fs=require('fs'),{spawn,spawnSync}=require('child_process'),assert=require('node:assert/strict')
const root='/downloads/rafeeq-successor',base='http://127.0.0.1:8803'
const {initializeTestEnvironment}=require(root+'/node_modules/@firebase/rules-unit-testing'),{doc,setDoc}=require(root+'/node_modules/firebase/firestore')
const steps=[{viewport:[390,1000]}],ev=(code,wait=200)=>steps.push({eval:code,wait})
const wait=(expression,message,n=160)=>ev(`(async()=>{for(let i=0;i<${n};i++){if(${expression})return true;await new Promise(r=>setTimeout(r,100))}throw Error(${JSON.stringify(message)}+document.body.innerText.slice(0,1300))})()`,50)
const click=text=>ev(`(()=>{const button=[...document.querySelectorAll('button')].find(element=>element.textContent.trim()===${JSON.stringify(text)});if(!button)throw Error('Missing button');button.click();return true})()`,250)
ev("(()=>{const f=window.fetch;window.fetch=(url,init)=>f(typeof url==='string'&&url.startsWith('https://rafeeq-eg.vercel.app')?url.replace('https://rafeeq-eg.vercel.app',location.origin):url,init);return true})()",30)
ev("window.__rfqDevSignIn('staff2@example.test','synthetic-emulator-1').then(()=>true)",1200)
wait("document.body.innerText.includes('حسابات مسجلة بـ Google')",'Dashboard missing')
ev("document.querySelector('[aria-label=القائمة]').click()",100)
ev("[...document.querySelectorAll('nav button')].find(button=>button.textContent.trim().startsWith('المساعد الذكي')).click();true",300)
click('الاستخدام')
ev("window.stat=(label)=>{const card=[...document.querySelectorAll('.rf-a-card')].find(element=>element.querySelector('p')?.textContent===label);if(!card)throw Error('Missing stat '+label);return{value:card.querySelector('.rf-num')?.textContent,text:card.innerText}};true",50)
wait("stat('طلبات مسجلة خلال 7 أيام').value==='4'&&document.body.innerText.includes('سجلات الخادم بصيغة ISO')",'Server metrics absent')
ev("(()=>{if(stat('ردود Gemini المؤكدة').value!=='25%'||stat('ردود احتياطية مسجلة').value!=='25%'||stat('متوسط زمن مسجّل صالح').value!=='150ms')throw Error('Server metrics invented success/latency');if(!document.body.innerText.includes('غير مصنف: 1 سجل'))throw Error('Unknown outcome concealed');if(document.documentElement.scrollWidth>innerWidth)throw Error('AI metrics overflow');return{actualServerRequests:4,oldAndFutureExcluded:true,geminiOnlyExplicitSuccess:1,mean150fromTwoValidSamples:true,unknownOutcomeDisclosed:1}})()",50)
steps.push({shot:'/downloads/analytics-ai-server-mobile.png'})
ev("fetch('/qa/mode?ai=error').then(()=>true)",50);click('تحديث إحصائيات المساعد')
wait("stat('طلبات مسجلة خلال 7 أيام').value==='4'&&document.body.innerText.includes('إحصائيات الخادم مش متاحة')",'Browser fallback not disclosed')
ev("(()=>{if(stat('متوسط زمن مسجّل صالح').value!=='150ms'||stat('ردود Gemini المؤكدة').value!=='25%')throw Error('Fallback window differs from server');return{browserFallbackStillSevenDays:true,sampleAndSourceExplicit:true}})()",50)
steps.push({shot:'/downloads/analytics-ai-fallback-mobile.png'},{block:['http://127.0.0.1:8085/*']})
click('تحديث إحصائيات المساعد')
wait("document.querySelector('[role=alert]')?.innerText.includes('الأرقام غير متاحة، مش صفر')",'Both-source failure became zero',180)
ev("(()=>{for(const label of ['طلبات مسجلة خلال 7 أيام','ردود Gemini المؤكدة','ردود احتياطية مسجلة','متوسط زمن مسجّل صالح'])if(stat(label).value!=='—')throw Error('Unavailable metric has a fabricated value');return{bothSourcesUnavailableAllDashes:true}})()",50)
steps.push({shot:'/downloads/analytics-ai-unavailable-mobile.png'},{block:[]})
ev("fetch('/qa/mode?ai=zero').then(()=>true)",50);click('تحديث إحصائيات المساعد')
wait("stat('طلبات مسجلة خلال 7 أيام').value==='0'&&document.body.innerText.includes('سجلات الخادم بصيغة ISO')",'Confirmed zero treated as API failure')
ev("(()=>{if(stat('ردود Gemini المؤكدة').value!=='—'||stat('متوسط زمن مسجّل صالح').value!=='—')throw Error('Undefined zero-denominator rate or mean fabricated');return{confirmedZeroIsNotFailedResponse:true,zeroDenominatorIsNotZeroPercent:true}})()",50)
steps.push({shot:'/downloads/analytics-ai-confirmed-zero.png'})
ev("fetch('/qa/mode?ai=ready').then(()=>true)",50);click('تحديث إحصائيات المساعد')
wait("stat('طلبات مسجلة خلال 7 أيام').value==='4'&&document.querySelector('figure')?.innerText.includes('5')",'Explicit server/chart refresh failed')
ev("({serverAndIndependentChartRecovered:true})",50)
steps.push({shot:'/downloads/analytics-ai-recovered-mobile.png'})

async function seed(){
 const first=spawnSync('node',['/tmp/seedrt.cjs'],{encoding:'utf8'});if(first.status)throw Error(first.stderr)
 const env=await initializeTestEnvironment({projectId:'rafeeq-22196',firestore:{host:'127.0.0.1',port:8085}})
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore(),now=Date.now(),rows=[{ok:true,fallbackUsed:false,latencyMs:100},{ok:false,fallbackUsed:true,latencyMs:200,reason:'api_error'},{},{ok:false,fallbackUsed:false,latencyMs:-1},{ok:true,fallbackUsed:false,latencyMs:9000,delta:-8*864e5},{ok:true,fallbackUsed:false,latencyMs:10000,delta:3600000}];for(let i=0;i<rows.length;i++){const {delta=-1000,...data}=rows[i];await setDoc(doc(db,'aiUsageLogs','r36-'+i),{...data,ts:new Date(now+delta).toISOString()})}});await env.cleanup()
}
async function api(){
 const sign=async email=>(await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'synthetic-emulator-1',returnSecureToken:true})})).json()).idToken
 const invoke=async token=>{const response=await fetch(base+'/api/ai',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action:'admin_ai_stats'})});return{status:response.status,...await response.json()}}
 assert.equal((await invoke()).status,401);assert.equal((await invoke(await sign('limited@example.test'))).status,403)
 const token=await sign('staff2@example.test');let result=await invoke(token);assert.equal(result.status,200);assert.equal(result.ok,true);assert.equal(result.total,4);assert.equal(result.geminiCount,1);assert.equal(result.avgMs,150);assert.equal(result.latencySamples,2)
 assert.ok(!JSON.stringify(result).includes('@example.test'))
 await fetch(base+'/qa/mode?ai=zero');result=await invoke(token);assert.equal(result.ok,true);assert.equal(result.total,0);assert.equal(result.successCount,0)
 await fetch(base+'/qa/mode?ai=error');result=await invoke(token);assert.equal(result.status,500);assert.equal(result.total,undefined)
 await fetch(base+'/qa/mode?ai=malformed');result=await invoke(token);assert.equal(result.status,500);assert.equal(result.total,undefined)
 await fetch(base+'/qa/mode?ai=ready');console.log('ACTUAL AI HANDLER: six authorization/source/zero/privacy checks passed')
}
async function main(){await seed();const server=spawn('node',[root+'/harness-local/analytics-server.mjs'],{stdio:['ignore',fs.openSync('/tmp/analytics-r36-server.log','w'),'inherit']});try{
 await new Promise(resolve=>setTimeout(resolve,500));await api()
 const result=spawnSync('node',['/tmp/cdp-hubs.cjs',base+'/#admin','/downloads/analytics-ai-final.png',JSON.stringify(steps)],{encoding:'utf8',timeout:85000});fs.writeFileSync('/tmp/analytics-r36-ui.log',result.stdout+result.stderr);console.log(result.stdout.slice(-3000));if(result.status)throw Error(result.stderr.slice(-2200))
 }finally{server.kill()}}
main().catch(error=>{console.error(error);process.exitCode=1})
