import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminBrandReference.jsx', import.meta.url), 'utf8')
test('published row count and the empty sentence appear only after a successful read', () => {
  assert.match(src, /loading \|\| readFailed \? at\('الصفوف المنشورة من الداشبورد'\)/)
  assert.match(src, /!loading && !readFailed && !published\.length/)
})
test('a failed read says the count is unknown and a retry clears the old message', () => {
  assert.match(src, /القراءة فشلت، فمش معروف كام صف منشور/)
  assert.match(src, /setReadFailed\(false\); setMessage\(''\)/)
})
