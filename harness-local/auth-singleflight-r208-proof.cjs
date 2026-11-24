const fs=require('fs'),{spawn,spawnSync}=require('child_process'),root=require('path').resolve(__dirname,'..');
(async()=>{const server=spawn(root+'/node_modules/.bin/vite',['--host','127.0.0.1','--port','8818','--config',root+'/harness-local/radio-r207-vite.config.mjs'],{cwd:root,env:{...process.env,VITE_FIREBASE_EMULATORS:'1'},stdio:['ignore',fs.openSync('/tmp/r208-auth-vite.log','w'),'inherit']});try{
for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:8818/harness-local/auth-singleflight-r208.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
const steps=[{eval:'authQA.run()'},{reload:true},{eval:'authQA.run()'}];
const result=spawnSync('node',[root+'/harness-local/cdp-driver.cjs','http://127.0.0.1:8818/harness-local/auth-singleflight-r208.html','/downloads/r208-auth-fixture.png',JSON.stringify(steps)],{encoding:'utf8',env:{...process.env,QA_BROWSER_ONLY:'1'},timeout:45000});process.stdout.write(result.stdout);process.stderr.write(result.stderr);if(result.status)throw Error('Controlled auth proof failed');
}finally{server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
