// One-minute measurement: does the support screen's card contain its own content at 1440?
// Navigates, signs in, opens الدعم الفني, presses the read gate, then compares the card's box with its children's.
const { spawn } = require('node:child_process')
const WS = require('/tmp/rafeeq/node_modules/ws')
const URL = 'http://127.0.0.1:5173/#admin'
const PORT = 9341
const sleep = ms => new Promise(r => setTimeout(r, ms))
const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/mm${Date.now()}`, 'about:blank'], { stdio: 'ignore' })

;(async () => {
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json`); break } catch { await sleep(200) } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
  const ws = new WS(list.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise(r => ws.on('open', r))
  let id = 0
  const pend = {}
  ws.on('message', m => { const d = JSON.parse(m); if (d.id && pend[d.id]) return pend[d.id](d.result) })
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (!r) return null; if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result?.value }

  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "localStorage.setItem('tour_done','1')" })
  await send('Page.navigate', { url: URL })
  for (let n = 0; n < 120; n++) { if (await ev("typeof window.__rfqDevSignIn==='function'||!!document.querySelector('#admin-main')")) break; await sleep(100) }
  if (!(await ev("!!document.querySelector('#admin-main')"))) { try { await send('Runtime.evaluate', { expression: "window.__rfqDevSignIn('iamahmedgamal.ag@gmail.com','local-dev-only-123')", returnByValue: true }) } catch {} ; await sleep(1500) }
  for (let n = 0; n < 200; n++) { if (await ev("!!document.querySelector('#admin-main')")) break; await sleep(100) }
  await ev("(()=>{const b=[...document.querySelectorAll('nav button')].find(x=>x.textContent.trim()==='الدعم الفني');if(b)b.click();return !!b})()")
  await sleep(1200)
  await ev("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='قراءة بيانات القسم');if(b)b.click();return !!b})()")
  await sleep(3500)
  const out = await ev(`(()=>{
    const card=[...document.querySelectorAll('section')].find(s=>s.textContent.includes('نطاق قائمة التذاكر'));
    if(!card) return {found:false};
    const r=card.getBoundingClientRect();
    const over=[...card.querySelectorAll('*')].map(e=>({tag:e.tagName,b:e.getBoundingClientRect()})).filter(x=>x.b.height>0&&x.b.bottom>r.bottom+2);
    return {found:true, cardTop:Math.round(r.top), cardBottom:Math.round(r.bottom), cardHeight:Math.round(r.height), overflowing:over.length, sample:over.slice(0,3).map(x=>x.tag+':'+Math.round(x.b.bottom)), style:{overflow:getComputedStyle(card).overflow, height:getComputedStyle(card).height, maxHeight:getComputedStyle(card).maxHeight}};
  })()`)
  console.log(JSON.stringify(out, null, 2))
  ch.kill(); process.exit(0)
})().catch(e => { ch.kill(); console.error('measure failed:', e.message); process.exit(1) })
