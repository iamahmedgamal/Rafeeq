import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminCustomerExport.jsx', import.meta.url), 'utf8')
test('an export log row with no recorded count says so instead of printing a bare unit', () => {
  assert.match(src, /Number\.isFinite\(row\.count\)/)
  assert.match(src, /عدد السجلات مش مسجّل/)
  assert.doesNotMatch(src, /\{row\.count\} سجل/)
})
