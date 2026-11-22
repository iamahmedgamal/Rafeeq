const fs = require('node:fs'), {spawn,spawnSync} = require('node:child_process'), path=require('node:path')
const root=path.resolve(__dirname,'..')
const steps=[{viewport:[390,844]}]
const ev=(eval,wait=150)=>steps.push({eval,wait})
ev(`(()=>{const text=document.body.innerText;if(!text.includes('وقت سعر المصدر')||!text.includes('Rates by Exchangerate.dev')||!text.includes('متأخرة 15 دقيقة')||!text.includes('القاهرة'))throw Error('Missing source/time/frequency');if(document.documentElement.scrollWidth>innerWidth)throw Error('Currency overflow');return{sourceTimeFrequencyAndAttributionVisible:true}})()`)
steps.push({shot:'/downloads/rafeeq-r60-currency-qualified-mobile.png'})
ev(`(()=>{const input=document.querySelector('input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'100');input.dispatchEvent(new Event('input',{bubbles:true}));return true})()`)
ev(`(()=>{if(!document.body.innerText.includes('5381.39'))throw Error('Rounded-rate precision still lost');return{fullPrecisionConversionVisible:true}})()`)
ev(`(()=>{document.querySelector('button[title="عكس التحويل"]').click();return true})()`)
ev(`(()=>{if(!document.body.innerText.includes('1.86 USD'))throw Error('Reciprocal conversion wrong');return{reciprocalDirectionVerified:true}})()`)
ev(`(()=>{const key='rafeeq_fx_cache_v3',v=JSON.parse(localStorage.getItem(key));v.marketSession='weekend';v.updatedAt=new Date(Date.now()-3*86400000).toISOString();v.effectiveAt=Object.fromEntries(Object.keys(v.rates).map(code=>[code,v.updatedAt]));localStorage.setItem(key,JSON.stringify(v));document.dispatchEvent(new Event('visibilitychange'));return true})()`,500)
ev(`(()=>{if(!document.body.innerText.includes('السوق مقفول')||!document.body.innerText.includes('4 أيام'))throw Error('Missing closed market disclosure');return {closedMarketVisible:true}})()`)
steps.push({shot:'/downloads/rafeeq-r60-currency-weekend-mobile.png'})
ev(`(()=>{const key='rafeeq_fx_cache_v3',v=JSON.parse(localStorage.getItem(key));v.marketSession='open';v.updatedAt=new Date(Date.now()-3600000).toISOString();v.effectiveAt=Object.fromEntries(Object.keys(v.rates).map(code=>[code,v.updatedAt]));localStorage.setItem(key,JSON.stringify(v));return true})()`)
ev(`(()=>{const key='rafeeq_fx_cache_v3',v=JSON.parse(localStorage.getItem(key));v.ts=Date.now()-16*60000;localStorage.setItem(key,JSON.stringify(v));document.dispatchEvent(new Event('visibilitychange'));return true})()`,800)
ev(`(()=>{if(!document.body.innerText.includes('تعذّر تحديث الأسعار'))throw Error('Silent stale fallback');return{staleWarningVisible:true}})()`)
steps.push({shot:'/downloads/rafeeq-r60-currency-stale-mobile.png'})
ev(`(()=>{const key='rafeeq_fx_cache_v3',v=JSON.parse(localStorage.getItem(key));v.updatedAt=new Date(Date.now()-3*86400000).toISOString();localStorage.setItem(key,JSON.stringify(v));document.dispatchEvent(new Event('visibilitychange'));return true})()`,800)
ev(`(()=>{const text=document.body.innerText;if(!text.includes('أقدم من المسموح')||text.includes('1 USD ≈'))throw Error('Too-old numeric quote still visible');return{tooOldQuoteSuppressed:true}})()`)
steps.push({shot:'/downloads/rafeeq-r60-currency-expired-mobile.png'})
const seed=`const now=Date.now();localStorage.setItem('rafeeq_fx_cache_v3',JSON.stringify({rates:{USD:53.813894,EUR:59.05,SAR:14.35,AED:14.65,GBP:70.47,KWD:172.92},base:'EGP',precision:'full',updatedAt:new Date(now-3600000).toISOString(),nextUpdateAt:new Date(now+3600000).toISOString(),source:'exchangerate.dev',sourceUrl:'https://exchangerate.dev',providerDelayMs:900000,marketSession:'open',rateType:'delayed-indicative',effectiveAt:Object.fromEntries(['USD','EUR','SAR','AED','GBP','KWD'].map(code=>[code,new Date(now-3600000).toISOString()])),fetchedAt:new Date(now).toISOString(),ts:now}));`
;(async()=>{
 const log=fs.openSync('/tmp/rafeeq-currency-vite.log','w')
 const server=spawn('node',[root+'/node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','8817'],{cwd:root,stdio:['ignore',log,log]})
 try{
  for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:8817/harness-local/reference-preview.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
  const result=spawnSync('node',[root+'/harness-local/cdp-driver.cjs','http://127.0.0.1:8817/harness-local/reference-preview.html?view=abroad','/downloads/rafeeq-r60-currency-final.png',JSON.stringify(steps)],{env:{...process.env,SEED:seed},encoding:'utf8',timeout:60000})
  fs.writeFileSync('/tmp/rafeeq-currency-ui.log',result.stdout+result.stderr)
  console.log(result.stdout);if(result.status)throw Error(result.stderr)
 }finally{server.kill()}
})().catch(error=>{console.error(error);process.exitCode=1})
