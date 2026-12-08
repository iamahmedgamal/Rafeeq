// The papers screen is a checklist, not a wall of citations. Each row is the document itself, and the
// citation it came from sits in one collapsed block under the list instead of repeating in every row.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const docs = app.slice(app.indexOf('data-testid="service-docs"'), app.indexOf('data-testid="service-docs-sources"'))

test('the checklist row shows the document, not the source it came from', () => {
  assert.ok(docs.includes('{r.nm}'), 'the row renders the document name')
  assert.ok(!docs.includes('{r.cit}'), 'the citation stays out of the row')
  assert.ok(docs.includes('aria-pressed={r.checked}'), 'the row is a real toggle')
})

test('every citation is still in the app, inside the one المصادر fold', () => {
  const at = app.indexOf('data-testid="service-docs-sources"')
  assert.ok(at > app.indexOf('data-testid="service-source-row"'), 'the citations sit inside the المصادر fold, not on the paper rows')
  assert.ok(at < app.indexOf('data-testid="service-sources-panel"'), 'and before the fee sources in the same fold')
  const srcs = app.slice(at, app.indexOf('data-testid="service-sources-panel"'))
  assert.ok(srcs.includes('r.srcs'), 'the sources are rendered, one line may carry more than one')
  assert.ok(!srcs.includes('{r.cit}'), 'the block reads sources from the map, not from a single citation field')
  assert.ok(!docs.includes('r.srcs'), 'and no source leaks back onto the paper row')
  assert.ok(srcs.includes('مصادر الأوراق'), 'the block names itself')
})

test('the steps read as numbered rows, not a paragraph list', () => {
  const steps = app.slice(app.indexOf('aria-label="الخطوات"'))
  assert.ok(steps.includes('{i+1}'), 'each step carries its number')
  assert.ok(steps.includes('list-none') || steps.includes('space-y-1.5'), 'the steps are compact rows')
})
