// Local proof for the archive page source. Serves the app from the vite dev server on one origin and mirrors
// files.quran.app under /qfa on that same origin, because the CDN sends no CORS header and a browser fetch would
// otherwise be refused. The reader's code is untouched: only window.__RFQ_QFA_BASE is pointed at the mirror.
import { createServer } from 'vite'
import http from 'node:http'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'

const PORT = 8791
const vite = await createServer({ server: { port: PORT, host: '127.0.0.1', strictPort: true }, logLevel: 'error' })
await vite.listen()

const proxy = http.createServer(async (req, res) => {
  if (!req.url.startsWith('/qfa/')) { res.statusCode = 404; res.end('no'); return }
  const target = 'https://files.quran.app' + req.url.slice(4)
  try {
    const up = await fetch(target, { headers: req.headers.range ? { Range: req.headers.range } : {} })
    res.statusCode = up.status
    for (const h of ['content-type', 'content-range', 'content-length', 'accept-ranges']) {
      const v = up.headers.get(h)
      if (v) res.setHeader(h, v)
    }
    res.setHeader('access-control-allow-origin', '*')
    const buf = Buffer.from(await up.arrayBuffer())
    res.end(buf)
  } catch (e) { res.statusCode = 502; res.end(String(e)) }
})
await new Promise(r => proxy.listen(PORT + 1, '127.0.0.1', r))
console.log('vite', PORT, 'proxy', PORT + 1)

const base = `http://127.0.0.1:${PORT + 1}/qfa/hafs/madani/zips`
const seed = `localStorage.setItem('disclaimer','1');localStorage.setItem('tour_done','1');for(const t of ['services','transit','family','worship','profile'])localStorage.setItem('rfq_tut_'+t,'1');window.__RFQ_QFA_BASE=${JSON.stringify(base)};`
const openReader = [
  { eval: `(()=>{const b=[...document.querySelectorAll('nav[aria-label="التنقل الرئيسي"] button')];const t=b.find(x=>/عباد/.test(x.innerText))||b[3];t.click();return t.innerText})()`, wait: 900 },
  { eval: `(()=>{const d=document.querySelector('[role=dialog]');if(d){[...d.querySelectorAll('button')].find(x=>x.textContent==='فهمت')?.click()}return true})()`, wait: 300 },
  { eval: `(()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.getBoundingClientRect().width>0);const t=b.find(x=>/افتح المصحف|كمّل من هنا|حمّل وافتح/.test(x.innerText));if(!t)return 'NOBTN:'+document.body.innerText.slice(0,300);t.click();return t.innerText})()`, wait: 7000 },
  { eval: `(()=>{const i=document.querySelector('img[alt^="صفحة"]');return i?{src:i.src.slice(0,64),nw:i.naturalWidth,nh:i.naturalHeight,css:i.getBoundingClientRect().width,filter:getComputedStyle(i).filter}:{noimg:document.body.innerText.slice(0,300)}})()`, wait: 2500 }
]
const steps = [
  { eval: `(async()=>{for(let i=0;i<200;i++){if(document.querySelector('nav[aria-label="التنقل الرئيسي"]'))return true;await new Promise(r=>setTimeout(r,100))}throw Error('no nav '+document.body.innerText.slice(0,300))})()`, wait: 300 },
  ...openReader,
  { viewport: [320, 720] }, { eval: `document.documentElement.classList.remove('dark');true`, wait: 400 },
  { shot: '/downloads/mushaf-archive-320-day.png' },
  { viewport: [390, 844] }, { shot: '/downloads/mushaf-archive-390-day.png' },
  { eval: `document.documentElement.classList.add('dark');true`, wait: 600 },
  { shot: '/downloads/mushaf-archive-390-night.png' },
  { viewport: [320, 720] }, { shot: '/downloads/mushaf-archive-320-night.png' },
  { eval: `(async()=>{const i=document.querySelector('img[alt^="صفحة"]');const k=await caches.keys();const c=await caches.open(k[0]);const all=await c.keys();return {img:i?i.src.slice(0,40):null,entries:all.length,keys:all.map(x=>x.url.replace(/^https?:\\/\\/[^/]+/,'')).slice(0,3)}})()`, wait: 500 }
]
const out = spawnSync('node', [new URL('./cdp-driver.cjs', import.meta.url).pathname, `http://127.0.0.1:${PORT}/`, '/downloads/mushaf-archive-final.png', JSON.stringify(steps)], {
  encoding: 'utf8', timeout: 95000, env: { ...process.env, QA_BROWSER_ONLY: '1', SEED: seed }
})
console.log('STDOUT\n' + (out.stdout || '').slice(-3000))
if (out.stderr) console.log('STDERR\n' + out.stderr.slice(-1500))
proxy.close(); await vite.close(); process.exit(out.status || 0)
