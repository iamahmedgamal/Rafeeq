// Free source-link checker. Reads the https links cited as sources in src/data and reports dead ones.
// Report only: it never edits data. Gentle on servers (4 at a time, different hosts, 400 ms gap, one request per host at a time is not needed at this size).
// Open Food Facts product pages are skipped on purpose (they are cited, not polled, to respect their rate limits).
import fs from 'node:fs'
import path from 'node:path'
const dir = path.resolve('src/data')
const urls = new Set()
for (const f of fs.readdirSync(dir)) {
  if (!/\.js$/.test(f)) continue
  const txt = fs.readFileSync(path.join(dir, f), 'utf8')
  for (const m of txt.matchAll(/(?:['"])?(?:sourceUrl|source|link|url)(?:['"])?\s*:\s*['"](https:\/\/[^'"\s]+)['"]/g)) urls.add(m[1])
}
// Include exact bundled records, including extraSources arrays, not only regex matches.
const { BUILTIN } = await import('../src/data/services.js')
for (const row of BUILTIN) for (const u of [row.sourceUrl, row.link, ...(row.extraSources||[])]) if(typeof u==='string'&&u.startsWith('https://'))urls.add(u)
const list = [...urls].filter(u => !/openfoodfacts\.org/.test(u))
const out = []
const sleep = ms => new Promise(r => setTimeout(r, ms))
async function check(u) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(u, { method, redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'RafeeqLinkCheck/1.0 (+source verification)' } })
      if (r.ok) return { url: u, status: r.status, ok: true }
      if (method === 'GET') return { url: u, status: r.status, ok: false }
    } catch (e) { if (method === 'GET') return { url: u, status: 0, ok: false, error: String(e.message || e).slice(0, 80) } }
  }
}
let i = 0
async function worker() { while (i < list.length) { const u = list[i++]; out.push(await check(u)); await sleep(400) } }
await Promise.all([worker(), worker(), worker(), worker()])
// 404/410 = dead link. 0 (no answer), 403, 429 and 5xx = could not be verified from this network (many .gov.eg sites block foreign/cloud IPs): listed apart, never called dead.
const bad = out.filter(x => !x.ok && [404, 410].includes(x.status))
const unverified = out.filter(x => !x.ok && ![404, 410].includes(x.status))
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/source-links.json', JSON.stringify({ checkedAt: new Date().toISOString(), total: out.length, dead: bad, unverified }, null, 2))
console.log(`checked ${out.length}, dead ${bad.length}, unverified ${unverified.length}`)
for (const b of bad) console.log('DEAD', b.status, b.url)
