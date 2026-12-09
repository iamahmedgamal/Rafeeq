import { createServer } from 'vite'
import http from 'node:http'
import { spawnSync } from 'node:child_process'
const PORT = 8793
const vite = await createServer({ server: { port: PORT, host: '127.0.0.1', strictPort: true }, logLevel: 'error' })
await vite.listen()
const proxy = http.createServer(async (req, res) => {
  if (!req.url.startsWith('/qfa/')) { res.statusCode = 404; res.end('no'); return }
  try {
    const up = await fetch('https://files.quran.app' + req.url.slice(4), { headers: req.headers.range ? { Range: req.headers.range } : {} })
    res.statusCode = up.status
    for (const h of ['content-type', 'content-range', 'content-length']) { const v = up.headers.get(h); if (v) res.setHeader(h, v) }
    res.setHeader('access-control-allow-origin', '*')
    res.end(Buffer.from(await up.arrayBuffer()))
  } catch (e) { res.statusCode = 502; res.end(String(e)) }
})
await new Promise(r => proxy.listen(PORT + 1, '127.0.0.1', r))
const url = m => `http://127.0.0.1:${PORT}/harness-local/mushafPageOnly.html?page=293&mode=${m}`
const steps = w => [
  { eval: `(async()=>{for(let i=0;i<300;i++){if(window.__done)return window.__proof;await new Promise(r=>setTimeout(r,100))}return 'timeout'})()`, wait: 500 },
  { viewport: [w, Math.round(w * 16 / 9)] }, { shot: `/downloads/mushaf-archive-${w}-day.png` },
  { eval: `true`, wait: 200 }
]
for (const [mode, w] of [['day', 320], ['day', 390], ['night', 390], ['night', 320]]) {
  const out = spawnSync('node', [new URL('./cdp-driver.cjs', import.meta.url).pathname, url(mode), `/downloads/mushaf-archive-${w}-${mode}.png`, JSON.stringify(steps(w))], { encoding: 'utf8', timeout: 40000, env: { ...process.env, QA_BROWSER_ONLY: '1' } })
  console.log(mode, w, '|', (out.stdout || '').replace(/\n/g, ' ').slice(0, 400), out.stderr ? 'ERR ' + out.stderr.slice(0, 300) : '')
}
proxy.close(); await vite.close(); process.exit(0)
