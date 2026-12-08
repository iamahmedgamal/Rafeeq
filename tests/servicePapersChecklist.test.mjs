// The papers screen is a checklist, not a wall of citations. Each row is the document itself, and the
// citation it came from sits in one collapsed block under the list instead of repeating in every row.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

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
  const steps = app.slice(app.indexOf('aria-label="الخطوات"'))
  assert.ok(steps.includes('{i+1}'), 'each step carries its number')
  assert.ok(steps.includes('list-none') || steps.includes('space-y-1.5'), 'the steps are compact rows')
})
