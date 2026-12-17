// The papers screen is a checklist, not a wall of citations. Each row is the document itself, and the
// citation it came from sits in one collapsed block under the list instead of repeating in every row.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'
import { docSources, docText } from '../src/utils/serviceTemplate.js'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const docs = app.slice(app.indexOf('data-testid="service-docs"'), app.indexOf('data-testid="service-docs-deps"'))
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')

test('the checklist row shows the document, not the source it came from', () => {
  assert.ok(docs.includes('{r.nm}'), 'the row renders the document name')
  assert.ok(!docs.includes('{r.cit}'), 'the citation stays out of the row')
  assert.ok(docs.includes('aria-pressed={r.checked}'), 'the row is a real toggle')
})

test('every citation is on the sources page, and none is on the paper rows', () => {
  assert.ok(!app.includes('data-testid="service-docs-sources"'), 'the citation block is gone from the card')
  assert.ok(!docs.includes('r.srcs'), 'and no source leaks back onto the paper row')
  assert.ok(page.includes('line.sources'), 'the page renders the sources of each line, one line may carry more than one')
  assert.ok(page.includes('سطور الأوراق'), 'the page names that list')
  assert.ok(page.includes('مفيش صفحة مسجلة للسطر ده'), 'and a line with no page says so instead of borrowing one')
})

test('the steps read as numbered rows, not a paragraph list', () => {
  const steps = app.slice(app.indexOf('aria-label={ts("الخطوات")}'))
  assert.ok(steps.includes('{i+1}'), 'each step carries its number')
  assert.ok(steps.includes('list-none') || steps.includes('space-y-1.5'), 'the steps are compact rows')
})

// The rule the checklist started from, now enforced on the data: a source is printed in one place, the المصادر
// fold, and never rides along at the end of the paper line it belongs to. Ahmed, 8 Dec.
const SRC_WORDS = ['دليل خدمات', 'بوابة', 'وزارة', 'قطاع', 'مركز خدمات مصر', 'الهيئة', 'مصلحة', 'موقع', 'قرار', 'منشور', 'صفحة', 'gov.eg', 'http', 'ملخص شروط', 'دليل الوزارات', 'جدول مستندات']
const trailingCite = text => {
  const t = String(text || '').trim()
  if (!t.endsWith(')')) return null
  let depth = 0
  for (let i = t.length - 1; i >= 0; i--) {
    if (t[i] === ')') depth++
    else if (t[i] === '(') {
      depth--
      if (depth === 0) return { before: t.slice(0, i).trim(), inside: t.slice(i + 1, -1) }
    }
  }
  return null
}
const sourceMap = JSON.parse(readFileSync(new URL('../src/data/serviceSourceMap.json', import.meta.url), 'utf8')).services
const paperLines = () => {
  const out = []
  for (const s of BUILTIN) for (const d of s.docs || []) out.push({ id: s.id, text: docText(d) })
  for (const [id, vs] of Object.entries(VARIANTS)) for (const v of vs || []) for (const d of v.docs || []) out.push({ id, text: docText(d) })
  return out
}

test('a paper line carries no citation of its own, except where the map keeps two identical sentences apart', () => {
  const offenders = [], exceptions = []
  for (const [id, entry] of Object.entries(sourceMap)) {
    const removed = new Set((entry.removed || []).map(r => String(r.text || '').trim()))
    for (const line of entry.kept) {
      const c = trailingCite(line.text)
      if (!c || !SRC_WORDS.some(w => c.inside.includes(w))) continue
      const bare = c.before.trim()
      if (removed.has(bare)) exceptions.push(id)
      else offenders.push(id + ': ' + String(line.text).slice(0, 70))
    }
  }
  assert.deepEqual(offenders, [], 'a citation rides at the end of a line whose sources the fold already prints: ' + offenders.join(' | '))
  assert.deepEqual([...new Set(exceptions)].sort(), ['vehicle-license-lost'], 'only a line whose bare sentence is a line the map removed keeps its citation, because that citation is the only thing telling them apart')
})

test('every line the map carries is the line the app shows, so its sources still resolve', () => {
  const shown = new Map()
  for (const { id, text } of paperLines()) {
    if (!shown.has(text.trim())) shown.set(text.trim(), new Set())
    shown.get(text.trim()).add(id)
  }
  const broken = []
  for (const [id, entry] of Object.entries(sourceMap)) {
    for (const line of entry.kept) {
      const text = String(line.text || '').trim()
      if (!(shown.get(text) || new Set()).has(id)) broken.push(id + ': the map line is not the line on screen - ' + text.slice(0, 60))
      else if (!docSources(text, id).length) broken.push(id + ': the line resolves to no source - ' + text.slice(0, 60))
    }
  }
  assert.deepEqual(broken, [], broken.join(' | '))
})
