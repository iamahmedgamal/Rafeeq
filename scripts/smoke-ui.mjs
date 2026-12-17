// Local, read-only UI smoke. Uses a fresh browser profile and blocks every
// non-local request so it cannot create production Firebase accounts/events.
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'

const origin=process.argv[2]||'http://127.0.0.1:5173'
const executable=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'rafeeq-ui-'))
const out=path.resolve('artifacts/ui')
await fs.mkdir(out,{recursive:true})
const chrome=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${profile}`,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=9223','about:blank'],{stdio:'ignore'})
let socket
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
try {
  let pages
  for(let i=0;i<60;i++) {try{pages=await fetch('http://127.0.0.1:9223/json').then(r=>r.json());if(pages.length)break}catch{}await pause(100)}
  if(!pages?.length)throw new Error('Browser did not start')
  socket=new WebSocket(pages[0].webSocketDebuggerUrl)
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject})
  let sequence=0
  const pending=new Map(),exceptions=[]
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))})
  socket.onmessage=event=>{
    const message=JSON.parse(event.data)
    if(message.id){const request=pending.get(message.id);if(request){pending.delete(message.id);message.error?request.reject(new Error(message.error.message)):request.resolve(message.result)}}
    if(message.method==='Runtime.exceptionThrown')exceptions.push(message.params.exceptionDetails.text+' '+(message.params.exceptionDetails.exception?.description||''))
    if(message.method==='Fetch.requestPaused'){
      const {requestId,request}=message.params
      const local=request.url.startsWith(origin)||request.url.startsWith('data:')||request.url.startsWith('blob:')
      send(local?'Fetch.continueRequest':'Fetch.failRequest',local?{requestId}:{requestId,errorReason:'BlockedByClient'}).catch(()=>{})
    }
  }
  await send('Page.enable');await send('Runtime.enable')
  await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    localStorage.setItem('disclaimer','1');localStorage.setItem('tour_done','1');localStorage.setItem('rfq_last_tab','home');localStorage.setItem('rfq_last_seen_build','268');
    for(const tab of ['services','transit','family','worship','community','abroad','schools','vault','bills','goals','emergency'])localStorage.setItem('rfq_tut_'+tab,'1');
    window.CapacitorCustomPlatform={name:'android'};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{}};
  `})
  const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result?.value}
  const wait=async expression=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await pause(100)}throw new Error('Timed out: '+expression+' | '+JSON.stringify(await evaluate('({text:document.body.innerText.slice(0,900),platform:window.Capacitor?.getPlatform?.()})'))+' | '+exceptions.join('\n'))}
  const screenshot=async name=>{const result=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(out,name+'.png'),Buffer.from(result.data,'base64'))}
  const click=async text=>{const clicked=await evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(el=>el.textContent.includes(${JSON.stringify(text)}));if(!button)return false;button.click();return true})()`);assert.ok(clicked,'Button: '+text)}
  // 17 Dec, third time this class of bug: scrollWidth compared against innerWidth cannot fail, because both
  // move together when the content is wide. innerWidth also reported a value the device never had. Measure the
  // box the page is actually laid out in (clientWidth) and compare it to the width we asked for, so a wrong
  // emulation shows up as a failed measurement instead of a green test.
  const assertFitsWidth=async expected=>{
    const box=await evaluate(`({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})`)
    assert.equal(box.client,expected,'emulated width is not the width under test: clientWidth='+box.client)
    assert.ok(box.scroll<=expected,'page is wider than '+expected+'px: scrollWidth='+box.scroll)
  }
  await send('Page.navigate',{url:origin})
  await wait("!!document.querySelector('.rf-home')")
  await evaluate('document.fonts.ready')
  await assertFitsWidth(390)
  await screenshot('home-light-390')
  await evaluate("document.documentElement.classList.add('dark')")
  await screenshot('home-dark-390')
  await send('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:true})
  await assertFitsWidth(320)
  await screenshot('home-dark-320')
  await click('الخزنة')
  await wait("document.body.textContent.includes('الخزنة')")
  await screenshot('vault-320')
  // Home is a client-side tab, not a history entry: reload the origin to get back to it.
  await send('Page.navigate',{url:origin})
  await wait("!!document.querySelector('.rf-home')")
  await click('صلاتك ومصحفك')
  await wait("document.body.textContent.includes('مواقيت الصلاة')")
  await screenshot('worship-320')
  await send('Page.navigate',{url:origin})
  await wait("!!document.querySelector('.rf-home')")
  await evaluate(`(async()=>{const {shareOrDownloadPngBlob}=await import('/src/utils/familyCard.js');const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;canvas.getContext('2d').fillRect(0,0,80,80);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));await shareOrDownloadPngBlob(blob,'smoke.png','اختبار المعاينة المحلية')})()`)
  await wait("!!document.getElementById('rfq-png-preview-modal')")
  await evaluate("history.back()")
  await wait("!document.getElementById('rfq-png-preview-modal') && !!document.querySelector('.rf-home')")
  assert.deepEqual(exceptions,[],'Uncaught application errors')
  await fs.writeFile(path.join(out,'smoke-result.json'),JSON.stringify({ok:true,widths:[390,320],screenshots:['home-light-390','home-dark-390','home-dark-320','vault-320','worship-320'],productionRequests:'blocked',exceptions},null,2))
  console.log('UI smoke passed: home light/dark at 390/320, vault, worship, no uncaught errors. External requests blocked.')
  await send('Browser.close').catch(()=>{})
} finally {
  socket?.close();chrome.kill()
  // Retain the isolated browser profile in the OS temporary directory; no user profile touched.
}
