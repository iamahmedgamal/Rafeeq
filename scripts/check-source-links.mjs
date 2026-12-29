// Free source-link checker. Reads the https links cited as sources in src/data and reports dead ones.
// Report only: it never edits data. Gentle on servers (4 at a time, different hosts, 400 ms gap, one request per host at a time is not needed at this size).
// Open Food Facts product pages are skipped on purpose (they are cited, not polled, to respect their rate limits).
import fs from 'node:fs'
import path from 'node:path'
import { recordRun } from './automationRun.mjs'

const startedAt = Date.now()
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
const checkedAt = new Date().toISOString()
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/source-links.json', JSON.stringify({ checkedAt, total: out.length, dead: bad, unverified }, null, 2))
console.log(`checked ${out.length}, dead ${bad.length}, unverified ${unverified.length}`)

// 29 Dec 2026 (main, on Ahmed's rule): a 404 that only exists inside an artifact is a source that was quietly dropped
// from the census. Every dead link is named in the run itself, and a dead link fails the run.
for (const b of bad.slice(0, 25)) console.error(`::error::cited source answers ${b.status}: ${b.url}`)
if (bad.length > 25) console.error(`::error::and ${bad.length - 25} more dead source(s): see reports/source-links.json`)
for (const u of unverified.slice(0, 10)) console.warn(`::warning::could not be verified from this runner (${u.status || 'no answer'}): ${u.url}`)
if (unverified.length > 10) console.warn(`::warning::and ${unverified.length - 10} more unverified source(s): see reports/source-links.json`)

// One row in the dashboard's own run history, so the census is a job that ran rather than a file someone has to open.
await recordRun({
  jobId: 'source_links',
  status: bad.length ? 'warning' : 'success',
  processedCount: out.length,
  durationMs: Date.now() - startedAt,
  summary: {
    dead: bad.length,
    unverified: unverified.length,
    report: 'reports/source-links.json',
    note: 'فحص صفحات المصادر المذكورة في الكتالوج. 404/410 = رابط ميت؛ 403/429/5xx = تعذّر التحقق من شبكة الـrunner وليست ميتة.'
  }
})

if (bad.length) {
  console.error(`::error::${bad.length} cited source(s) answer 404/410. A fee or a price that cites a dead page cannot be checked by anyone.`)
  process.exit(1)
}
