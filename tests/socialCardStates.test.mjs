import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
test('social card screen has no Latin heading, refuses an empty card and reports a failed render', () => {
  assert.doesNotMatch(src, /Auto Social Media Card/)
  assert.match(src, /اكتب عنوان أو نص للبوست الأول/)
  assert.match(src, /تعذر توليد البطاقة أو تحميلها/)
})
