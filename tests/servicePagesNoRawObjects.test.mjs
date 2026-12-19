import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { BUILTIN } from '../src/data/services.js'

// 19 Dec 2026: twelve generated service pages printed «[object Object]» 43 times where a document line
// carried the case it applies to, because the generator escaped the object instead of reading it. The app
// read the same lines correctly, so the data was never wrong — the page was. This test holds the generated
// output, not the data: no page may print a raw object, and every conditional document still has to appear.
const repo = path.dirname(path.dirname(nativeFilePath(new URL(import.meta.url))))
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rafeeq-seo-objects-'))
execFileSync(process.execPath, [path.join(repo, 'scripts/gen-seo.mjs')], { cwd: out, encoding: 'utf8' })

const dir = path.join(out, 'public/services')
const pages = fs.readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => ({ id: d.name, html: fs.readFileSync(path.join(dir, d.name, 'index.html'), 'utf8') }))

test('no generated service page prints a raw object', () => {
  const bad = pages.filter((p) => p.html.includes('[object Object]')).map((p) => p.id)
  assert.deepEqual(bad, [], `these pages print [object Object]: ${bad.join(', ')}`)
})

test('no generated service page prints undefined or NaN', () => {
  const bad = pages
    .filter((p) => /\bundefined\b/.test(p.html.replace(/<script[\s\S]*?<\/script>/g, '')) || />\s*NaN\s*</.test(p.html))
    .map((p) => p.id)
  assert.deepEqual(bad, [], `these pages print undefined or NaN: ${bad.join(', ')}`)
})

// 19 Dec 2026: death-cert copies the source's own «1. / 2. / 3.» lines as steps of their own, so an ordered
// list numbered them again and the page printed «1.6.», «2.7.», «3.8.» — two numbers glued together. A step
// that arrives already numbered is a sub-step; no page may show a step starting with its own number.
test('no step starts with a number of its own', () => {
  const bad = []
  for (const p of pages) {
    const section = p.html.match(/<h2>الخطوات<\/h2>([\s\S]*?)(?:<h2>|<p class="card">|$)/)
    if (!section) continue
    for (const li of section[1].matchAll(/<li>([\s\S]*?)<\/li>/g)) {
      const text = li[1].replace(/<[^>]+>/g, ' ').trim()
      if (/^\d{1,2}[.)]/.test(text)) bad.push(`${p.id}: «${text.slice(0, 60)}»`)
    }
    if (/\d+\.\d+\./.test(section[1].replace(/<[^>]+>/g, ' '))) bad.push(`${p.id}: two numbers glued together`)
  }
  assert.deepEqual(bad, [], bad.join('\n'))
})

test('a document line that only applies in some cases keeps its case on the page', () => {
  const byId = new Map(pages.map((p) => [p.id, p.html]))
  const escape = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const conditional = []
  for (const s of BUILTIN) {
    for (const d of s.docs || []) if (d && typeof d === 'object' && typeof d.text === 'string') conditional.push({ id: s.id, doc: d })
  }
  assert.ok(conditional.length > 0, 'the catalogue still has conditional document lines to check')
  const missing = []
  for (const { id, doc } of conditional) {
    const html = byId.get(id)
    if (!html) { missing.push(`${id}: no page`); continue }
    if (!html.includes(escape(doc.text))) missing.push(`${id}: «${doc.text}» is not on the page`)
    if (typeof doc.if === 'string' && !html.includes(escape(doc.if))) missing.push(`${id}: «${doc.if}» case is not on the page`)
  }
  assert.deepEqual(missing, [], missing.join('\n'))
})
