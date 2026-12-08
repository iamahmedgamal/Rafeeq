// A price still names its own source, but the row no longer carries it: every source and its read date moved
// into one collapsed «المصادر الرسمية» panel at the end of the screen, so the row is only the choice.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const grid = app.split('\n').find(l => l.includes('data-testid="service-options"') && l.includes('opts.length>=2')) || ''
const panel = app.slice(app.indexOf('data-testid="service-sources-panel"'))

test('the type row is a choice, not a citation', () => {
  assert.ok(grid.length, 'the chip row exists')
  assert.ok(!/<a\s/.test(grid), 'no link inside the choice')
  assert.ok(!/مصدر الرسم|sourceLabel|feeSourceHref/.test(grid), 'no source line on the row')
  assert.match(grid, /aria-pressed=\{on\}/, 'the chosen type is pressed')
  assert.match(grid, /setFeePick/, 'tapping the type sets the fee it prices')
})

test('the source and its read date live in the panel at the end', () => {
  assert.ok(panel.includes('service-sources-panel'))
  assert.ok(panel.includes('المصادر الرسمية'))
  assert.match(panel, /feeSourceHref\(f\)/)
  assert.match(panel, /sourceDate/)
  assert.match(panel, /مُراجع/)
  assert.match(panel, /sourceLabel\(cur,href\)/)
})

test('the chosen type is the one the trip carries', () => {
  assert.match(app, /fee:feePick\[s\.id\]\|\|0/, 'the trip stores the chosen fee')
  assert.match(app, /feePicked:feePick\[s\.id\]!=null/, 'and remembers it was chosen, not defaulted')
})
