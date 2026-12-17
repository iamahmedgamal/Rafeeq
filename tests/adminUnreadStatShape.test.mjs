import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const ui = readFileSync(new URL('../src/admin/ui.jsx', import.meta.url), 'utf8')
const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const strip = readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
test('a stat whose value was never read renders a dashed placeholder, not a bare dash', () => {
  assert.match(ui, /const unread = value === '\\u2014'/)
  assert.match(ui, /border-dashed[^"]*">\{adminText\(lang, 'لسه ما اتحمّلش'\)\}<\/p>/)
})
test('unread queue rows are dashed pills that cannot be mistaken for a count', () => {
  assert.match(overview, /border-dashed[^']*'[^?]*\? \(queueAllPending \? 'لسه ما اتقرأش'|لسه ما اتقرأش/)
})
test('summary strip secondary text is no longer the 3.2:1 grey', () => {
  assert.doesNotMatch(strip, /dark:text-slate-500/)
  assert.doesNotMatch(strip, /text-slate-400 /)
})
