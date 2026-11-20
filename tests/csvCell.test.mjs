import assert from 'node:assert/strict'
import test from 'node:test'
import { csvCell } from '../src/utils/csvCell.js'

test('CSV keeps spreadsheet-like text literal and escapes delimiters', () => {
  assert.equal(csvCell(' =example'), '"\' =example"')
  assert.equal(csvCell('@name'), '"\'@name"')
  assert.equal(csvCell('أهلاً، "رفيق"'), '"أهلاً، ""رفيق"""')
  assert.equal(csvCell(-12), '"-12"')
})
