// A price names its own source. The estimate block above is a different claim, so the fee row carries the date and
// the link the record holds instead of leaving the reader to guess which of the links below belongs to the number.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const row = app.split('\n').find(l => l.includes('data-testid="service-options"') && l.includes('opts.length===1')) || ''

test('the fee row reads its own record, not the block above', () => {
  assert.match(row, /rawFee=fs\[o\.idx\]\|\|\{\}/, 'the row must take the fee it displays')
  assert.match(row, /rawFee\.sourceUrl/)
  assert.match(row, /rawFee\.sourceDate/)
})

test('a sourced fee shows an openable link and the review date on the row', () => {
  assert.match(row, /href=\{feeSrc\}/)
  assert.match(row, /المصدر/)
  assert.match(row, /مُراجع/)
  assert.match(row, /dmyOf\(Date\.parse\(feeDate\)\)/)
})

test('nothing is invented when the record has neither', () => {
  assert.ok(row.includes("test(rawFee.sourceUrl||'')"), 'only a checked source is rendered')
  assert.ok(row.includes("test(rawFee.sourceDate||'')"), 'only a checked date is rendered')
  assert.match(row, /feeSrc&&/, 'no empty link')
  assert.match(row, /feeDate&&/, 'no empty date')
})
