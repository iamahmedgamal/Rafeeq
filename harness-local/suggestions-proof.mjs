// Drives a local Chrome over CDP to photograph the suggestion flow: the app screen a person uses, and the dashboard
// queue the reviewer uses. Local emulator only.
import { writeFileSync } from 'node:fs'

const CHROME = 'http://127.0.0.1:9222'
const APP = 'http://127.0.0.1:5199/'
const PROJECT = 'rafeeq-22196'
const REST = `http://127.0.0.1:8085/v1/projects/${PROJECT}/databases/(default)/documents`

const PRODUCT = { name: 'جبنة رومي الأسرة', gtin: '6223000758565' }

async function connect() {
  const list = await (await fetch(`${CHROME}/json/list`)).json()
  const page = list.find(t => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }) })
  let seq = 0
  const pending = new Map()
  ws.addEventListener('message', event => {
    const msg = JSON.parse(event.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
    }
  })
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
  return { send, close: () => ws.close() }
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const { send, close } = await connect()
  await send('Page.enable')
  await send('Runtime.enable')

  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(`${result.exceptionDetails.text}: ${expression.slice(0, 120)}`)
    return result.result?.value
  }
  const waitFor = async (expression, timeoutMs = 20000, label = expression) => {
    const started = Date.now()
    while (Date.now() - started < timeoutMs) {
      if (await evaluate(`(()=>{try{return !!(${expression})}catch{return false}})()`)) return true
      await sleep(250)
    }
    throw new Error(`timed out waiting for ${label}`)
  }
  const viewport = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile })
  const shot = async path => {
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    writeFileSync(path, Buffer.from(data, 'base64'))
    console.log('shot', path)
  }
  const clickText = async (text, tag = '*') => {
    const ok = await evaluate(`(()=>{const els=[...document.querySelectorAll('${tag}')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(e.textContent.trim()===${JSON.stringify(text)}||e.textContent.includes(${JSON.stringify(text)}))});const el=els[0];if(!el)return false;el.scrollIntoView({block:'center'});el.click();return true})()`)
    if (!ok) throw new Error(`no element with text ${text}`)
    await sleep(400)
  }
  const fillSheet = async text => {
    await evaluate(`(()=>{const root=document.querySelector('[aria-labelledby="suggestion-sheet-title"]');const t=root.querySelector('textarea');const setT=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;setT.call(t,${JSON.stringify(text)});t.dispatchEvent(new Event('input',{bubbles:true}));const inputs=[...root.querySelectorAll('input')];const setI=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setI.call(inputs[0],${JSON.stringify(PRODUCT.name)});inputs[0].dispatchEvent(new Event('input',{bubbles:true}));setI.call(inputs[1],${JSON.stringify(PRODUCT.gtin)});inputs[1].dispatchEvent(new Event('input',{bubbles:true}));return true})()`)
    await sleep(250)
  }
  const sendOnce = async (text, shotPath) => {
    await clickText('اقتراح جديد', 'button')
    await waitFor(`!!document.querySelector('[aria-labelledby="suggestion-sheet-title"]')`, 8000, 'suggestion sheet')
    await clickText('منتج ناقص', 'button')
    await fillSheet(text)
    if (shotPath) await shot(shotPath)
    await clickText('إرسال الاقتراح', 'button')
    await waitFor(`/وصلنا اقتراحك|وصلنا قبل كده/.test(document.body.innerText)`, 35000, 'send result')
    await sleep(300)
    if (shotPath) await shot(shotPath.replace('.png', '-result.png'))
    await clickText('تمام', 'button')
    await sleep(900)
  }

  // ---------- sign in on the local console, then open the app itself ----------
  await viewport(430, 932, true)
  await send('Page.navigate', { url: `${APP}#admin` })
  await sleep(3000)
  if (await evaluate(`document.body.innerText.includes('دخول تجريبي')`)) {
    await clickText('دخول تجريبي', 'button')
    await sleep(3000)
  }
  await waitFor(`!!document.querySelector('[aria-label="القائمة"]')`, 25000, 'dashboard sidebar')
  await evaluate(`localStorage.setItem('rfq_last_tab','suggest')`)
  await send('Page.navigate', { url: `${APP}?admin_preview=1` })
  await sleep(4000)
  for (let i = 0; i < 6; i += 1) {
    const moved = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>['التالي','تخطّي','ابدأ','يلا'].includes(x.textContent.trim()));if(!b)return false;b.click();return true})()`)
    if (!moved) break
    await sleep(700)
  }
  await sleep(800)
  await waitFor(`document.body.innerText.includes('اقتراح')`, 20000, 'support tab')
  await shot('/downloads/sug-1-app-support.png')

  // Three attempts from the same account for the same product: the person edits the words each time, which is
  // exactly the case that used to make three rows.
  await sendOnce('جبنة رومي «الأسرة» مش موجودة في الدليل، والباركود 6223000758565.', '/downloads/sug-2-app-sheet.png')
  await sendOnce('المنتج ده ناقص: جبنة رومي الأسرة، باركود 6223000758565.')
  await sendOnce('يا ريت تضيفوا جبنة رومي الأسرة (6223000758565) لأنها مش موجودة.')
  await sleep(1200)
  await shot('/downloads/sug-4-app-mine.png')

  // Two more people asked for the same product, so the reviewer sees one row with a count instead of three.
  const value = v => (v === null || v === undefined ? { nullValue: null } : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)])) } } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) })
  const seedOther = async (id, uid, name, text, hoursAgo) => {
    const body = { fields: { type: value('product'), text: value(text), target: value({ kind: 'product', id: 'p-romy-osra', label: 'جبنة رومي الأسرة' }), payload: value({ gtin: PRODUCT.gtin, name: PRODUCT.name }), uid: value(uid), name: value(name), status: value('pending'), createdAt: value(new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString()) } }
    const response = await fetch(`${REST}/suggestions/${id}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!response.ok) throw new Error(`seed ${id}: ${response.status}`)
  }
  await seedOther('s_demo_hala', 'u_demo_hala', 'هالة', 'مفيش جبنة رومي الأسرة في الدليل، ومكتوب عليها منتج مصري.', 2)
  await seedOther('s_demo_tarek', 'u_demo_tarek', 'طارق', 'جبنة رومي الأسرة ناقصة من قسم المنتجات.', 1)

  // ---------- the dashboard ----------
  await viewport(1440, 1100, false)
  await send('Page.navigate', { url: `${APP}#admin` })
  await sleep(3000)
  await waitFor(`!!document.querySelector('[aria-label="القائمة"]')`, 25000, 'dashboard sidebar')
  await sleep(500)
  await clickText('اقتراحات المستخدمين', 'nav button')
  await sleep(800)
  if (await evaluate(`document.body.innerText.includes('لم يُقرأ بعد')`)) {
    await clickText('قراءة بيانات القسم', 'button')
    await sleep(1200)
  }
  await clickText('حمّل الطابور', 'button')
  await waitFor(`document.body.innerText.includes('مستني المراجعة (')`, 30000, 'queue rows')
  await sleep(800)
  await shot('/downloads/sug-5-dashboard-queue.png')

  // ---------- the decision, through the real server function against the emulator ----------
  const { reviewSuggestion } = await import('../server/_suggestions.js')
  const base = REST
  const path = `projects/${PROJECT}/databases/(default)/documents`
  const headers = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }
  const decision = await reviewSuggestion({
    base, path, headers, suggestionId: 's_demo_edit', decision: 'accepted',
    source: 'https://www.cairo.gov.eg/ar/Pages/transport.aspx — أجرة خط 954 من جدول هيئة النقل العام', staff: { email: 'iamahmedgamal.ag@gmail.com' }
  })
  console.log('review result', JSON.stringify(decision))
  const ledger = await (await fetch(`${base}/pointsLedger`, { headers })).json()
  console.log('ledger rows', JSON.stringify((ledger.documents || []).map(d => d.name.split('/').pop())))
  await clickText('حدّث الطابور', 'button')
  await waitFor(`document.body.innerText.includes('مقبول (')`, 25000, 'status counts')
  await clickText('مقبول (', 'button')
  await waitFor(`document.body.innerText.includes('اتقبل')`, 25000, 'accepted row')
  await sleep(600)
  await shot('/downloads/sug-6-dashboard-accepted.png')

  close()
}

main().catch(error => { console.error('FAILED', error.message); process.exit(1) })
