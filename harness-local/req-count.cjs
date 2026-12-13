// How many Firestore requests one dashboard home open makes, counted at the wire against the local emulator.
//
// Production reads are metered, so this counts against the emulator: every request the page sends to 127.0.0.1:8085
// is recorded and classified. Same method before and after a change, so the two numbers are comparable.
//
// Usage (emulators + seed + vite already running, all inside one shell call):
//   node harness-local/req-count.cjs
const { spawn } = require('node:child_process')
const path = require('node:path')
const WS = require('../node_modules/ws')

const URL = process.env.DASH_URL || 'http://127.0.0.1:5173/#admin'
const PORT = 9339
const sleep = ms => new Promise(r => setTimeout(r, ms))

const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/rc${Date.now()}`, 'about:blank'], { stdio: 'ignore' })

const kindOf = url => {
  if (/:runQuery/.test(url)) return 'runQuery'
  if (/:runAggregationQuery/.test(url)) return 'runAggregationQuery'
  if (/:batchGet/.test(url)) return 'batchGet'
  if (/:commit/.test(url)) return 'commit'
  if (/Listen\/channel/.test(url)) return 'listen'
  if (/\/documents\/[^:?]+$/.test(url)) return 'getDoc'
  return 'other'
}

;(async () => {
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json`); break } catch { await sleep(200) } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
  const ws = new WS(list.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise(r => ws.on('open', r))
  let id = 0
  const pend = {}
  const seen = []
  ws.on('message', m => {
    const d = JSON.parse(m)
    if (d.id && pend[d.id]) return pend[d.id](d.result)
    if (d.method === 'Network.responseReceived' && /127\.0\.0\.1:8085/.test(d.params.response.url)) {
      seen.push({ kind: kindOf(d.params.response.url), url: d.params.response.url })
    }
  })
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async e => {
    const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })
    if (!r) return null
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text)
    return r.result?.value
  }

  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "localStorage.setItem('tour_done','1')" })
  await send('Page.navigate', { url: URL })
  for (let n = 0; n < 120; n++) { if (await ev("typeof window.__rfqDevSignIn==='function'||!!document.querySelector('#admin-main')")) break; await sleep(100) }
  if (!(await ev("!!document.querySelector('#admin-main')"))) {
    try { await send('Runtime.evaluate', { expression: "window.__rfqDevSignIn('iamahmedgamal.ag@gmail.com','local-dev-only-123')", returnByValue: true }) } catch {}
    await sleep(1500)
  }
  for (let n = 0; n < 200; n++) { if (await ev("!!document.querySelector('#admin-main')")) break; await sleep(100) }
  await sleep(9000)   // let every mount-time read and listener settle

  const firstOpen = seen.length
  // A second open inside the same session: a reload keeps sessionStorage, so the session cache is still there.
  seen.length = 0
  await send('Page.reload')
  await sleep(1200)
  for (let n = 0; n < 200; n++) { if (await ev("!!document.querySelector('#admin-main')")) break; await sleep(100) }
  await sleep(9000)
  const secondOpen = seen.length
  const byKind = {}
  for (const s of seen) byKind[s.kind] = (byKind[s.kind] || 0) + 1
  const collections = {}
  for (const s of seen) {
    const m = s.url.match(/documents\/([A-Za-z_]+)/)
    if (m) collections[m[1]] = (collections[m[1]] || 0) + 1
  }
  console.log(JSON.stringify({ firstOpen, secondOpen, secondByKind: byKind, collectionsTouched: Object.keys(collections).length }, null, 2))
  ch.kill(); process.exit(0)
})().catch(e => { ch.kill(); console.error('req-count failed:', e.message); process.exit(1) })
