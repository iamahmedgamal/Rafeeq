// Device-shaped proof of the product barcode scan: a real EAN-13 in front of a real camera stream,
// through the app's own scan code, to the product card a person sees.
//
// Chrome's fake camera plays a Y4M file, so the frames the app decodes are a real barcode image,
// not a search box typed into. The app is served by `npx vite dev`; nothing is published.
//
//   node harness-local/barcode-scan-proof.cjs <barcode> <outDir> [appUrl]
//
// Before it runs, the barcode Y4M has to exist at /tmp/bc/barcode.y4m. Build one with the EAN-13
// renderer the proof uses (gen-barcode.mjs in the same commit) and ffmpeg:
//   node harness-local/gen-barcode.mjs 6223000350065
//   ffmpeg -y -loop 1 -i /tmp/bc/barcode.ppm -t 3 -r 10 -pix_fmt yuv420p -f yuv4mpegpipe /tmp/bc/barcode.y4m
//
// The camera permission the APK gets from the system is granted here by replacing the native
// plugin's check, because a desktop browser has no RafeeqSystem plugin. Everything after that
// check - getUserMedia, the frame loop, the steady-read confirm, the lookup - is the shipped code.
const {spawn}=require('child_process')
const WS=require(require('path').resolve(__dirname,'../node_modules/ws'))
const fs=require('fs')
const code=process.argv[2]||'6223000350065'
const OUT=process.argv[3]||'/downloads'
const URL_=process.argv[4]||'http://127.0.0.1:5199/'
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
 '--remote-debugging-port=9341','--user-data-dir=/tmp/cdpprof'+Date.now(),
 '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
 '--use-file-for-fake-video-capture=/tmp/bc/barcode.y4m','about:blank'],{stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
;(async()=>{
  for(let r=0;r<80;r++){try{await fetch('http://127.0.0.1:9341/json');break}catch{await sleep(200)}}
  const list=await (await fetch('http://127.0.0.1:9341/json')).json()
  const ws=new WS(list.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.on('open',r))
  let id=0;const pend={}
  ws.on('message',m=>{const d=JSON.parse(m);if(d.id&&pend[d.id]){pend[d.id](d.result);delete pend[d.id]}
    if(d.method==='Runtime.exceptionThrown')console.log('EXC',JSON.stringify(d.params.exceptionDetails).slice(0,400))})
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))})
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r&&r.exceptionDetails)return 'ERR:'+JSON.stringify(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r?.result?.value}
  const shot=async name=>{const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(OUT+'/'+name,Buffer.from(s.data,'base64'));console.log('shot',name)}
  const text=async()=>String(await ev('document.body.innerText')).replace(/\n+/g,' | ')
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable')
  await send('Network.setBlockedURLs',{urls:['*firestore.googleapis.com*','*firebaseio.com*','*firebaseinstallations.googleapis.com*','*identitytoolkit.googleapis.com*']})
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.androidBridge={postMessage(){}};localStorage.setItem('disclaimer','1');localStorage.setItem('rfq_theme_intro_done','1');localStorage.removeItem('rfq_theme_intro_pending');localStorage.setItem('rfq_perms_done','1');localStorage.setItem('rfq_tut_products','2');localStorage.setItem('rfq_tut_home','2');`})
  await send('Page.navigate',{url:URL_});await sleep(9000)
  console.log('open products',await ev(`(()=>{const b=[...document.querySelectorAll('button,a,div')].filter(e=>e.innerText&&e.innerText.trim().startsWith('بدّل منتجك'));if(!b.length)return 'no tile';b[0].click();return 'ok'})()`))
  await sleep(3500)
  await shot('01-products-directory.png')
  await ev(`(()=>{const p=window.Capacitor?.Plugins?.RafeeqSystem;if(p)p.ensureCameraPermission=async()=>({granted:true});window.Capacitor.isNativePlatform=()=>false;return true})()`)
  console.log('start scan',await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.innerText.includes('امسح باركود'));if(!b)return 'no scan button';b.click();return 'ok'})()`))
  let held=''
  for(let i=0;i<20;i++){await sleep(500);const t=await text();if(t.includes('قرينا الباركود')){held=t;break}}
  console.log('held:',held.slice(0,120)||'(nothing read)')
  await shot('02-scan-hold.png')
  console.log('accept',await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.innerText.trim()==='هات المنتج');if(!b)return 'no accept';b.click();return 'ok'})()`))
  await sleep(2500)
  console.log('result:',await ev(`(()=>{const d=document.querySelector('[role=dialog]');const m=document.querySelector('main');return (d?d.innerText:(m?m.innerText:'')).replace(/\\n+/g,' | ').slice(0,400)})()`))
  await shot('03-scanned-product.png')
  ch.kill();process.exit(held?0:1)
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)})
