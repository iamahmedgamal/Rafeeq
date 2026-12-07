import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the assistant readout in general settings never prints a dash as if it were a number', () => {
  assert.equal(/طلبات: \{aiStats\.total\?\?'—'\}/.test(src), false)
  assert.equal(/محلي: \{aiStats\.fallback\?\?'—'\}/.test(src), false)
  assert.equal(/متوسط: \{aiStats\.avgMs==null\?'—'/.test(src), false)
})
