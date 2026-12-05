// Renders the licences page from licences.json. No dependencies, no framework.
//
//   node licences/build.mjs          write public/licences/index.html and licences/out/*
//   node licences/build.mjs --check  fail if the committed page is out of date
//
// The JSON is the single source: the page, the Markdown and the About strings all
// come from it, so the page cannot drift from the assets it describes.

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

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function renderHtml(data) {
  const lic = Object.fromEntries(data.licences.map((l) => [l.id, l]))
  const p = []
  p.push(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>التراخيص والنسب — ${esc(data.app.nameAr || data.app.name)}</title>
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
.foot{margin-top:30px;font-size:12px;color:#6B7C7A}
</style>
</head>
<body>
<div class="wrap">
<h1>التراخيص والنسب</h1>
<p class="lead">كل ما يستخدمه ${esc(data.app.nameAr || data.app.name)} من أعمال الآخرين، وترخيصه، ونسبه.<span class="en">Everything third-party in ${esc(data.app.name)}, its licence and its credit.</span></p>`)
  for (const e of data.entries) {
    let badge
    if (e.licence) {
      badge = `<a class="lic" href="#${esc(e.licence)}">${esc(lic[e.licence].name)}</a>`
      for (const x of e.alsoLicences || []) badge += ` <a class="lic" href="#${esc(x)}">${esc(lic[x].name)}</a>`
    } else if (e.statement) {
      badge = `<a class="lic none" href="#${esc(e.statement)}">علامة تجارية · trademark, no licence</a>`
    } else {
      badge = '<span class="lic none">ملكية عامة · public domain</span>'
    }
    let files = ''
    if (e.assets.length) {
      const items = e.assets.map((a) => `<li>${esc(a)}</li>`).join('')
      files = `<details><summary>${e.assets.length} ملف · files</summary><ul class="files">${items}</ul></details>`
    }
    p.push(`<div class="card" id="${esc(e.id)}">
<h2>${esc(e.title.ar)}</h2>
<p class="en">${esc(e.title.en)}</p>
${badge}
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
  const s = data.statement
  p.push(`<div class="card" id="trademark">
<h2>${esc(s.title.ar)}</h2>
<p class="en">${esc(s.title.en)}</p>
<p class="credit">${esc(s.text.ar)}<span class="en">${esc(s.text.en)}</span></p>
</div>`)
  p.push(`<p class="foot">${esc(data.app.nameAr || data.app.name)} ${esc(data.app.version)} (build ${esc(data.app.build)}) · تم التوليد في ${esc(data.generated)} من licences.json</p>
</div>
</body>
</html>
`)
  return p.join('\n')
}

function renderMd(data) {
  const lic = Object.fromEntries(data.licences.map((l) => [l.id, l]))
  const out = [`# Licences and credits — Rafeeq ${data.app.version} (build ${data.app.build})`, '', 'Generated from src/data/licences.json. Do not edit by hand.', '']
  for (const e of data.entries) {
    out.push(`## ${e.title.ar} / ${e.title.en}`)
    if (e.licence) out.push('Licence: ' + [lic[e.licence].name, ...(e.alsoLicences || []).map((x) => lic[x].name)].join(' + '))
    else if (e.statement) out.push('Licence: none. Trademark, shown for identification. See the trademark statement.')
    else out.push('Licence: public domain, no attribution required.')
    out.push('', e.credit.en, '')
    if (e.assets.length) {
      out.push(`${e.assets.length} file(s):`)
      for (const a of e.assets) out.push('- `' + a + '`')
      out.push('')
    }
  }
  out.push('## Licence texts', '')
  for (const l of data.licences) out.push(`- ${l.name} — ${l.url} — \`${l.text}\``)
  out.push('', '## Trademarks', '', data.statement.text.en, '')
  return out.join('\n')
}

const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
const html = renderHtml(data)
const md = renderMd(data)

if (check) {
  const cur = fs.existsSync(pagePath) ? fs.readFileSync(pagePath, 'utf8') : ''
  if (cur !== html) {
    console.error('LICENCES PAGE OUT OF DATE: run `node licences/build.mjs` and commit public/licences/index.html')
    process.exit(1)
  }
  console.log('licences page up to date (' + data.entries.length + ' entries)')
} else {
  fs.mkdirSync(path.dirname(pagePath), { recursive: true })
  fs.writeFileSync(pagePath, html)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'licences.md'), md)
  fs.writeFileSync(path.join(outDir, 'about.json'), JSON.stringify(data.about, null, 1))
  const n = data.entries.reduce((a, e) => a + e.assets.length, 0)
  console.log(`entries ${data.entries.length}, files listed ${n}, licences ${data.licences.length}`)
  console.log('wrote ' + path.relative(root, pagePath))
}
