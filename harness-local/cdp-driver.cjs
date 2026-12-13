const {spawn}=require('child_process');const WS=require('../node_modules/ws');const fs=require('fs')
const [,, url, out, stepsJson]=process.argv;const steps=JSON.parse(stepsJson)
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=9334','--user-data-dir=/tmp/cdpprof7'+Date.now(),'about:blank'],{stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
;(async()=>{
  for(let r=0;r<50;r++){try{await fetch('http://127.0.0.1:9334/json');break}catch{await sleep(200)}}
  const list=await (await fetch('http://127.0.0.1:9334/json')).json()
  const ws=new WS(list.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.on('open',r))
  let id=0;const pend={};ws.on('message',m=>{const d=JSON.parse(m);if(d.id&&pend[d.id])pend[d.id](d.result)})
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))})
  const heldRequests=[]
  ws.on('message',m=>{const d=JSON.parse(m);if(d.method==='Fetch.requestPaused')heldRequests.push(d.params.requestId)})
  const ev=async(e)=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(!r)throw new Error('CDP returned no result for '+e.slice(0,80));if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+' '+JSON.stringify(r.exceptionDetails.exception));return r.result?.value}
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:'/downloads/rafeeq-local-downloads'});await send('Page.enable');await send('Runtime.enable');ws.on('message',m=>{const d=JSON.parse(m);if(d.method==='Runtime.exceptionThrown')console.log('EXC',JSON.stringify(d.params.exceptionDetails).slice(0,500))});await send('Network.enable')
  // Every https request is cut off so a run cannot reach anything outside the local emulators - except the hosts
  // named in ALLOW_HOSTS, which a capture needs when it has to show a number a public source really returned.
  // setBlockedURLs cannot make an exception, so when there is a list the filtering happens in Fetch instead.
  const allowHosts=(process.env.ALLOW_HOSTS||'').split(',').map(x=>x.trim()).filter(Boolean)
  if(allowHosts.length){
    ws.on('message',m=>{const d=JSON.parse(m);if(d.method!=='Fetch.requestPaused')return;const u=d.params.request.url;const id=d.params.requestId
      if(allowHosts.some(h=>u.includes(h)))send('Fetch.continueRequest',{requestId:id});else send('Fetch.failRequest',{requestId:id,errorReason:'Failed'})})
    await send('Fetch.enable',{patterns:[{urlPattern:'https://*',requestStage:'Request'}]})
  } else {
    await send('Network.setBlockedURLs',{urls:['https://*']})
  }
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`${process.env.QA_BROWSER_ONLY?'':'window.androidBridge={postMessage(){}};'}localStorage.setItem('disclaimer','1');${process.env.SEED||''}`})
  await send('Page.navigate',{url});for(let n=0;n<100;n++){if(await ev("typeof window.__rfqDevSignIn==='function'"))break;await sleep(100)};await sleep(700)
  const tap=async(x,y)=>{for(const t of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type:t,x,y,button:'left',clickCount:1});await sleep(900)}
  for(const s of steps){
    if(s.tapSelector){const p=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(s.tapSelector)});if(!e)throw Error('Tap selector absent');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await sleep(200);await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(350)} else if(s.key){await send('Input.dispatchKeyEvent',{type:'keyDown',key:s.key,...(s.key==='Enter'?{text:'\r',unmodifiedText:'\r'}:{}),...(s.key==='Enter'?{code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13}:s.key==='Escape'?{code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key:s.key,...(s.key==='Enter'?{code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13}:s.key==='Escape'?{code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27}:{})});await sleep(150)} else if(s.hold){await send('Fetch.enable',{patterns:s.hold.map(urlPattern=>({urlPattern,requestStage:'Request'}))});await sleep(50)} else if(s.failHeld){for(const requestId of heldRequests.splice(0))await send('Fetch.failRequest',{requestId,errorReason:'Failed'});await send('Fetch.disable');await sleep(50)} else if(s.touchMode!==undefined){await send('Emulation.setTouchEmulationEnabled',{enabled:s.touchMode,maxTouchPoints:2});await sleep(100)} else if(s.block){await send('Network.setBlockedURLs',{urls:['https://*',...s.block]});await sleep(100)} else if(s.media){await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:s.media}]});await sleep(300)} else if(s.reload){await send('Page.reload');await sleep(7000)} else if(s.viewport){await send('Emulation.setDeviceMetricsOverride',{width:s.viewport[0],height:s.viewport[1],deviceScaleFactor:1,mobile:false});await sleep(500)} else if(s.shot){const image=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(s.shot,Buffer.from(image.data,'base64'))} else if(s.tap){ // pointer tap on the element whose own text starts with s.tap (deepest), optional nth
      const pos=await ev(`(()=>{const q=${JSON.stringify(s.tap)};const c=[...document.querySelectorAll('button,[role=button],a,div,span,p,h3')].filter(x=>x.innerText&&x.innerText.trim().startsWith(q)&&x.getBoundingClientRect().width>0);const e=c[${s.nth||0}<0?c.length-1:${s.nth||0}];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,tag:e.tagName}})()`)
      console.log('tap',s.tap,JSON.stringify(pos)); if(pos){await sleep(300);const p2=await ev(`(()=>{const q=${JSON.stringify(s.tap)};const c=[...document.querySelectorAll('button,[role=button],a,div,span,p,h3')].filter(x=>x.innerText&&x.innerText.trim().startsWith(q)&&x.getBoundingClientRect().width>0);const e=c[${s.nth||0}<0?c.length-1:${s.nth||0}];const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);const top=await ev(`(()=>{const e=document.elementFromPoint(${p2.x},${p2.y});return e?e.tagName+':'+(e.innerText||'').slice(0,30):null})()`);console.log(' hit',top);await tap(p2.x,p2.y)}
    } else if(s.open){const F=`(${fs.readFileSync('/tmp/openbtn.js','utf8')})(${JSON.stringify(s.open)})`;await ev(F);await sleep(400);const p2=await ev(F);console.log('open',JSON.stringify(p2));if(p2)await tap(p2.x,p2.y);await sleep(1200)}
    else if(s.wheel!==undefined){await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:s.x??180,y:s.y??410,deltaX:0,deltaY:s.wheel});await sleep(350)}
    else if(s.arrow){const top=await ev(`(()=>{const e=document.elementFromPoint(330,93);return e?e.tagName+':'+(e.closest('button')?'button':'nobutton'):null})()`);console.log('arrow hit',top);await tap(330,93)}
    else if(s.tapR){const r=await ev(`(()=>{const b=document.querySelector('div.fixed.z-30 button');const r=b.getBoundingClientRect();return {y:r.y+r.height/2,w:innerWidth,l:r.left,rt:r.right}})()`);console.log('R',JSON.stringify(r));await tap(r.l>=r.w-10?r.w-6:(r.l+r.rt)/2,r.y)}
    else if(s.eval){console.log('eval',JSON.stringify(await ev(s.eval)));await sleep(s.wait||1500)}
    else if(s.text){await send('Input.insertText',{text:s.text});await sleep(s.wait||700)}
    else if(s.drag){const [x0,y0,x1,y1]=s.drag;await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0,id:1}]});for(let i=1;i<=8;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/8,y:y0+(y1-y0)*i/8,id:1}]});await sleep(30)}await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(s.fast?80:500)}
    else if(s.pinch){const [d0,d1]=s.pinch;const cx=195,cy=450;await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx-d0/2,y:cy,id:1},{x:cx+d0/2,y:cy,id:2}]});for(let i=1;i<=8;i++){const d=d0+(d1-d0)*i/8;await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx-d/2,y:cy,id:1},{x:cx+d/2,y:cy,id:2}]});await sleep(30)}await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(500)}
    else if(s.scroll!==undefined){await ev(`window.scrollTo(0,${s.scroll})`);await sleep(500)}
    else if(s.scrollTo){await ev(`(()=>{const q=${JSON.stringify(s.scrollTo)};const e=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&x.innerText&&x.innerText.includes(q));if(e)e.scrollIntoView({block:'center'});return !!e})()`);await sleep(600)}
  }
  await sleep(3000);const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out,Buffer.from(s.data,'base64'))
  console.log('BODY',await ev(`(()=>{const m=document.querySelector('main');return document.body.innerText.length+'|'+document.body.innerText.slice(0,700)+' MAIN:'+(m?m.getBoundingClientRect().height+':'+getComputedStyle(m).opacity:'none')+' SY:'+scrollY+' H:'+document.documentElement.scrollHeight})()`))
  ch.kill();process.exit(0)
})().catch(error=>{ch.kill();console.error(error);process.exit(1)})
