// A price still names its own source, but the row no longer carries it: every source and its read date moved
// into one collapsed «المصادر الرسمية» panel at the end of the screen, so the row is only the choice.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const grid = app.split('\n').find(l => l.includes('data-testid="service-options"') && l.includes('opts.length>=2')) || ''
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')

test('the type row is a choice, not a citation', () => {
  assert.ok(grid.length, 'the chip row exists')
  assert.ok(!/<a\s/.test(grid), 'no link inside the choice')
  assert.ok(!/مصدر الرسم|sourceLabel|feeSourceHref/.test(grid), 'no source line on the row')
  assert.match(grid, /aria-pressed=\{on\}/, 'the chosen type is pressed')
  assert.match(grid, /setFeePick/, 'tapping the type sets the fee it prices')
})

test('the source and its read date live on the sources page', () => {
  assert.ok(!app.includes('service-sources-panel'), 'the card no longer carries a fee sources panel')
  assert.match(page, /feeSourceHref\(f\)/, 'the page reads the fee page from the same helper')
  assert.match(page, /fee\.date/, 'and its read date')
  assert.match(page, /مُراجع/, 'the date is labelled')
  assert.match(page, /hostOf\(fee\.url\)/, 'the row names the host of the page it was read from')
})
