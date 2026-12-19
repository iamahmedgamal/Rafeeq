// Renders the licences page from a licences JSON file. No dependencies, no framework.
//
//   node licences/build.mjs                                  Rafeeq: src/data/licences.json -> public/licences/index.html
//   node licences/build.mjs --check                          fail if the committed page is out of date
//   node licences/build.mjs --data src/data/licences.reader.json --out public/reader-licences/index.html
//
// The JSON is the single source: the page, the Markdown and the About strings all
// come from it, so the page cannot drift from the assets it describes. The data is
// validated before anything is written: every entry must name a licence or a status,
// and every declared licence must be used by an entry.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : dflt }
const dataPath = path.resolve(root, arg('--data', 'src/data/licences.json'))
const outDir = path.join(here, 'out')
const pagePath = path.resolve(root, arg('--out', 'public/licences/index.html'))
const check = process.argv.includes('--check')

// The install push closes the page, after the last attribution: same card, same sentence and the
// same button as the generated service pages (scripts/gen-seo.mjs), so the one page a reader reaches
// from a credit link still offers the app without interrupting the list of credits.
// Muse 17 Dec: no page links the APK file directly; the install page offers the download.
const APK_URL = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk'
const PUSH_LINE = 'في التطبيق باقي الخدمات، وبيشتغل من غير إنترنت.'

const STATUSES = ['trademark', 'public-domain']

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function validate(data, where) {
  const problems = []
  const ids = (data.licences || []).map((l) => l.id)
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i)
  if (dup.length) problems.push(`duplicate licence id(s): ${[...new Set(dup)].join(', ')}`)
  for (const l of data.licences || []) {
    for (const f of ['id', 'name', 'url', 'text']) if (!l[f]) problems.push(`licence ${l.id || '(no id)'}: missing ${f}`)
  }
  const used = new Set()
  for (const e of data.entries || []) {
    const tag = e.id || '(entry with no id)'
    const L = e.licence
    if (!L || typeof L !== 'object' || Array.isArray(L)) { problems.push(`${tag}: no licence field — say what applies, an id or a status`); continue }
    const hasId = typeof L.id === 'string' && L.id.length > 0
    const hasStatus = typeof L.status === 'string' && L.status.length > 0
    if (hasId === hasStatus) problems.push(`${tag}: licence must name exactly one of id or status`)
    if (hasStatus && !STATUSES.includes(L.status)) problems.push(`${tag}: unknown status "${L.status}" (known: ${STATUSES.join(', ')})`)
    if (hasId) {
      if (!ids.includes(L.id)) problems.push(`${tag}: licence id "${L.id}" is not declared in licences[]`)
      used.add(L.id)
      for (const x of L.also || []) {
        if (!ids.includes(x)) problems.push(`${tag}: also "${x}" is not declared in licences[]`)
        if (x === L.id) problems.push(`${tag}: also repeats its own id "${x}"`)
        used.add(x)
      }
    }
    if (typeof e.attributionRequired !== 'boolean') problems.push(`${tag}: attributionRequired must be true or false`)
    if (!Array.isArray(e.assets) || e.assets.length === 0) problems.push(`${tag}: no assets listed`)
    for (const f of ['ar', 'en']) {
      if (!e.title || !e.title[f]) problems.push(`${tag}: title.${f} missing`)
      if (!e.credit || !e.credit[f]) problems.push(`${tag}: credit.${f} missing`)
    }
  }
  for (const id of ids) if (!used.has(id)) problems.push(`licence "${id}" is declared but no entry uses it`)
  if (problems.length) {
    console.error(`licences data is inconsistent (${where}):`)
    for (const p of problems) console.error('  - ' + p)
    process.exit(1)
  }
}

function badges(e, lic) {
  const L = e.licence
  if (L.status === 'trademark') return `<a class="lic none" href="#trademark">علامة تجارية · trademark, no licence</a>`
  if (L.status === 'public-domain') return `<span class="lic none">ملكية عامة · public domain</span>`
  let b = `<a class="lic" href="#${esc(L.id)}">${esc(lic[L.id].name)}</a>`
  for (const x of L.also || []) b += ` <a class="lic" href="#${esc(x)}">${esc(lic[x].name)}</a>`
  return b
}

function renderHtml(data) {
  const lic = Object.fromEntries(data.licences.map((l) => [l.id, l]))
  const p = []
  p.push(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>التراخيص والنسب — ${esc(data.app.nameAr || data.app.name)}</title>
<link rel="stylesheet" href="/site-motion.css">
<style>
:root{--ink:#123F46;--mint:#BDE5D9;--paper:#F7F8F4;--line:#E2E6E4}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}
.wrap{max-width:760px;margin:0 auto;padding:28px 20px 64px}
h1{font-size:24px;margin:0 0 6px}
.lead{color:#4A5F5C;font-size:14px;margin:0 0 24px}
.lead .en{display:block;margin-top:4px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 18px;margin:0 0 14px}
.card h2{font-size:17px;margin:0 0 4px}
.en{color:#5C6F6C;font-size:13px;direction:ltr;text-align:left;margin:2px 0 10px}
.en a{overflow-wrap:anywhere}
.lic{display:inline-block;background:var(--mint);color:var(--ink);border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;margin:0 0 10px;text-decoration:none}
.lic.none{background:#F1E4C3}
.credit{font-size:14px;margin:0 0 10px}
.credit .en{display:block;font-size:12px;margin:6px 0 0}
details{font-size:13px}
summary{cursor:pointer;color:#3B5A57;font-weight:600}
ul.files{margin:8px 0 0;padding:0 18px 0 0;font-size:12px;color:#5C6F6C;direction:ltr;text-align:left}
ul.files li{margin:2px 0;word-break:break-all}
a{color:#0B6B63}
h2.sec{font-size:18px;margin:34px 0 10px}
pre{white-space:pre-wrap;background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px;font-size:12px;direction:ltr;text-align:left;max-height:320px;overflow:auto}
.cta{display:inline-block;background:#0F766E;color:#fff;border-radius:14px;padding:10px 22px;text-decoration:none;font-weight:700}
.foot{margin-top:30px;font-size:12px;color:#5B6B6E}
</style>
</head>
<body>
<div class="wrap">
<h1>التراخيص والنسب</h1>
<p class="lead">كل ما يستخدمه ${esc(data.app.nameAr || data.app.name)} من أعمال الآخرين، وترخيصه، ونسبه.<span class="en">Everything third-party in ${esc(data.app.name)}, its licence and its credit.</span></p>`)
  for (const e of data.entries) {
    let files = ''
    if (e.assets.length) {
      const items = e.assets.map((a) => `<li>${esc(a)}</li>`).join('')
      files = `<details><summary>${e.assets.length} ملف · files</summary><ul class="files">${items}</ul></details>`
    }
    p.push(`<div class="card" id="${esc(e.id)}">
<h2>${esc(e.title.ar)}</h2>
<p class="en">${esc(e.title.en)}</p>
${badges(e, lic)}
<p class="credit">${esc(e.credit.ar)}<span class="en">${esc(e.credit.en)}</span></p>
${files}
</div>`)
  }
  p.push('<h2 class="sec">نصوص التراخيص · Licence texts</h2>')
  for (const l of data.licences) {
    const f = path.join(here, l.text)
    const body = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '(text missing)'
    p.push(`<div class="card" id="${esc(l.id)}">
<h2>${esc(l.name)}</h2>
<p class="en"><a href="${esc(l.url)}">${esc(l.url)}</a></p>
<details><summary>النص الكامل · full text</summary><pre>${esc(body)}</pre></details>
</div>`)
  }
  if (data.statement) {
    const s = data.statement
    p.push(`<div class="card" id="${esc(s.id || 'trademark')}">
<h2>${esc(s.title.ar)}</h2>
<p class="en">${esc(s.title.en)}</p>
<p class="credit">${esc(s.text.ar)}<span class="en">${esc(s.text.en)}</span></p>
</div>`)
  }
  p.push(`<div class="card"><strong>حمّل تطبيق رفيق مجاناً</strong><p>${PUSH_LINE}</p><a class="cta" href="/install">حمّل التطبيق</a></div>`)
  // No stored date in this line: it would be true on the day it was written and quietly false after,
  // and a wall-clock date here would turn `--check` red every day after generation. The version and
  // build above are the ones this page was actually generated against.
  if (stamp) p.push(`<p class="foot">${stamp}</p>
</div>
<script src="/site-motion.js" defer></script>
</body>
</html>
`)
  return p.join('\n')
}

function renderMd(data) {
  const lic = Object.fromEntries(data.licences.map((l) => [l.id, l]))
  const out = [`# Licences and credits — ${data.app.name} ${data.app.version} (build ${data.app.build})`, '', `Generated from ${path.basename(dataPath)}. Do not edit by hand.`, '']
  for (const e of data.entries) {
    out.push(`## ${e.title.ar} / ${e.title.en}`)
    const L = e.licence
    if (L.id) out.push('Licence: ' + [lic[L.id].name, ...(L.also || []).map((x) => lic[x].name)].join(' + '))
    else if (L.status === 'trademark') out.push('Licence: none. Trademark, shown only to identify the company or product. See the trademark statement.')
    else out.push('Licence: none. Public domain, no attribution required.')
    out.push('', e.credit.en, '')
    if (e.assets.length) {
      out.push(`${e.assets.length} file(s):`)
      for (const a of e.assets) out.push('- `' + a + '`')
      out.push('')
    }
  }
  out.push('## Licence texts', '')
  for (const l of data.licences) out.push(`- ${l.name} — ${l.url} — \`${l.text}\``)
  if (data.statement) out.push('', '## Trademarks', '', data.statement.text.en, '')
  return out.join('\n')
}

const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'))

// The page names the build it was generated against, read from public/version.json at generation time.
// A version stored in licences.json goes stale the day after it is written and the page keeps printing
// it as fact; this page is public, so the number has to come from the file the build itself uses.
// A field that cannot be resolved is left out, never guessed: no version.json, no version in the line.
const versionPath = path.resolve(root, 'public/version.json')
const buildInfo = (() => { try { return JSON.parse(fs.readFileSync(versionPath, 'utf8')) } catch { return {} } })()
if (buildInfo.version) data.app.version = buildInfo.version
if (buildInfo.build) data.app.build = buildInfo.build
else if (buildInfo.version) data.app.build = ''
const stamp = buildInfo.version ? `${esc(data.app.nameAr || data.app.name)} ${esc(buildInfo.version)}${buildInfo.build ? ` (build ${esc(buildInfo.build)})` : ''}` : ''
// A share-alike archive the page names has to be a file a reader can open. `open-data-archive/` is a repository
// folder, not a URL, so a small archive is copied into the published tree at build time - one copy, written from the
// archive itself, so the published file can never say something the archive does not. The 5 MB ceiling is Ahmed's
// (19 Dec 2026): above it the page links the repository instead of shipping the file.
const PUBLISHED_ARCHIVE_LIMIT = 5 * 1024 * 1024
const archiveDir = path.join(root, 'open-data-archive')
const publishedDir = path.join(root, 'public', 'open-data')
if (fs.existsSync(archiveDir) && !check) {
  fs.mkdirSync(publishedDir, { recursive: true })
  for (const entry of fs.readdirSync(archiveDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    const from = path.join(archiveDir, entry.name)
    const size = fs.statSync(from).size
    if (size > PUBLISHED_ARCHIVE_LIMIT) continue
    fs.copyFileSync(from, path.join(publishedDir, entry.name))
  }
}
validate(data, path.relative(root, dataPath))
const html = renderHtml(data)
const md = renderMd(data)

if (check) {
  const cur = fs.existsSync(pagePath) ? fs.readFileSync(pagePath, 'utf8') : ''
  if (cur !== html) {
    console.error('LICENCES PAGE OUT OF DATE: run `node licences/build.mjs` and commit ' + path.relative(root, pagePath))
    process.exit(1)
  }
  console.log(`licences page up to date (${data.entries.length} entries, ${data.licences.length} licences, all used)`)
} else {
  fs.mkdirSync(path.dirname(pagePath), { recursive: true })
  fs.writeFileSync(pagePath, html)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'licences.md'), md)
  fs.writeFileSync(path.join(outDir, 'about.json'), JSON.stringify(data.about, null, 1))
  const n = data.entries.reduce((a, e) => a + e.assets.length, 0)
  console.log(`entries ${data.entries.length}, files listed ${n}, licences ${data.licences.length} (all used)`)
  console.log('wrote ' + path.relative(root, pagePath))
}
