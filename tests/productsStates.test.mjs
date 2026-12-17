// The products screen printed «محمّل 0 اقتراح» and «محمّل فيها 0 سجل» before and after a failed read, named the
// Radar screen in Latin, and printed the raw classification id in a confirmation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminProducts.jsx', import.meta.url), 'utf8')
test('loaded counts print only when their read landed', () => {
  assert.ok(!src.includes('محمّل {suggestions.length} اقتراح'))
  assert.ok(!src.includes('محمّل فيها {products.length} سجل'))
  assert.match(src, /readLanded\(result\.pending\?\.state\)\?at\('محمّل \{count\} اقتراح\.',\{count:suggestions\.length\}\)/)
  assert.match(src, /readLanded\(result\.products\?\.state\)\?at\('محمّل فيها \{count\} سجل فقط\.',\{count:products\.length\}\)/)
  assert.match(src, /مش معروف لأن القراءة ما اكتملتش/)
})
test('the unpublish confirmation names the classification in words', () => {
  assert.ok(!src.includes("'+draft.classification+'"))
  assert.match(src, /CLASSIFICATION_LABELS\[draft\.classification\]/)
})
test('the screen calls the radar screen by its Arabic name', () => {
  assert.doesNotMatch(src, /Radar/)
})
