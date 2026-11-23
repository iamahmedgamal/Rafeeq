const fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process'),root=require('node:path').resolve(__dirname,'..');
const steps=[{viewport:[390,844]},
{eval:`(()=>{radioQA.click=()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('تشغيل البث المباشر')||b.textContent.includes('إيقاف الإذاعة')).click();radioQA.click();return true})()`,wait:280},
{eval:`(()=>{if(!document.body.textContent.includes('البث أخد وقت طويل')||document.body.textContent.includes('إيقاف الإذاعة'))throw Error('Timeout state wrong');radioQA.old=radioQA.pending.at(-1);radioQA.atTimeout=radioQA.calls.length;return {timeoutSettled:true,calls:radioQA.calls.length}})()`,wait:15},
{shot:'/downloads/rafeeq-r124-radio-timeout.png'},
{eval:`(()=>{radioQA.click();return true})()`,wait:20},
{eval:`(()=>{radioQA.old.resolve();return true})()`,wait:20},
{eval:`(()=>{if(!document.body.textContent.includes('جاري الاتصال'))throw Error('Stale resolution changed retry');radioQA.pending.at(-1).resolve();return true})()`,wait:20},
{eval:`(()=>{if(!document.body.textContent.includes('إيقاف الإذاعة')||document.body.textContent.includes('البث أخد وقت طويل'))throw Error('Retry success not clean');return {retryPlaying:true,oldAttemptIgnored:true}})()`,wait:10},
{shot:'/downloads/rafeeq-r124-radio-retry.png'},
{eval:`(()=>{radioQA.click();return true})()`,wait:20},
{eval:`(()=>{if(document.body.textContent.includes('إيقاف الإذاعة')||document.querySelectorAll('audio')[1].getAttribute('src'))throw Error('Stop failed');return {stopped:true,calls:radioQA.calls.length}})()`,wait:10},
{shot:'/downloads/rafeeq-r124-radio-stopped.png'}];
(async()=>{const server=spawn('node',[root+'/node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','8814'],{cwd:root,stdio:['ignore',fs.openSync('/tmp/rafeeq-radio-vite.log','w'),'inherit']});try{for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:8814/harness-local/radio-preview.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}const r=spawnSync('node',[root+'/harness-local/cdp-driver.cjs','http://127.0.0.1:8814/harness-local/radio-preview.html','/downloads/rafeeq-r124-radio-final.png',JSON.stringify(steps)],{encoding:'utf8',timeout:60000});fs.writeFileSync('/tmp/rafeeq-r124-radio-proof.log',r.stdout+r.stderr);console.log(r.stdout);if(r.status)throw Error(r.stderr)}finally{server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
