// A price names its own source. The estimate block above is a different claim, so the fee row carries the date and
// the link the record holds instead of leaving the reader to guess which of the links below belongs to the number.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const row = app.split('\n').find(l => l.includes('data-testid="service-options"') && l.includes('opts.length===1')) || ''

test('the fee row reads its own record, not the block above', () => {
  assert.match(row, /rawFee=fs\[o\.idx\]\|\|\{\}/, 'the row must take the fee it displays')
  // The record keeps a row's own page in source; sourceUrl is the older spelling. feeSourceHref reads both, and it
  // refuses a row whose source could not be opened, so the row can never offer a dead link.
  assert.match(row, /feeSourceHref\(rawFee\)/)
  assert.match(row, /rawFee\.sourceDate/)
})

test('a sourced fee shows an openable link and the review date on the row', () => {
  assert.match(row, /href=\{feeSrc\}/)
  assert.match(row, /sourceLabel\(cur,feeSrc\)/, 'the link is labelled with the site, not with the word source')
  assert.match(row, /مُراجع/)
  assert.match(row, /dmyOf\(Date\.parse\(feeDate\)\)/)
})

test('nothing is invented when the record has neither', () => {
  assert.ok(!/rawFee\.sourceUrl/.test(row), 'the row does not read one spelling of the source and miss the other')
  assert.ok(row.includes("test(rawFee.sourceDate||'')"), 'only a checked date is rendered')
  assert.match(row, /feeSrc&&/, 'no empty link')
  assert.match(row, /feeDate&&/, 'no empty date')
})

test('the grid button stays clean and the selected fee names its source below it', () => {
  const grid = app.split('\n').find(l => l.includes('opts.length>=2')) || ''
  // No link inside the tap target: a link in a button is a coin flip between opening the link and choosing the type.
  assert.ok(!/<a\s/.test(grid.split('service-option-source')[0]), 'the grid buttons carry no link')
  assert.match(grid, /data-testid="service-option-source"/)
  assert.match(grid, /مصدر الرسم المختار/)
  assert.match(grid, /fs\[feePick\[cur\.id\]\|\|0\]/, 'it reads the fee the reader selected')
  assert.match(grid, /href=\{src\}/)
  assert.match(grid, /sourceLabel\(cur,src\)/, 'the link is labelled with the site')
})
