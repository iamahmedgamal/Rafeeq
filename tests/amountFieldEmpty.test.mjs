import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: an empty amount box showed a bold «0» with a bold «ج.م», which reads as a recorded zero in an app
// where zero is a real amount. The field must look empty until a number is typed.
test('the amount field does not look like a saved zero', () => {
  const src = readFileSync('src/components/Expenses.jsx', 'utf8')
  assert.ok(!/placeholder="0"/.test(src), 'the amount field still shows a bare zero as its hint')
  assert.match(src, /placeholder=\{trEn\('مثال: 150', lang\)\}/, 'the hint is not an example')
  assert.match(src, /placeholder:font-normal/, 'the hint inherits the field weight, so it reads as a value')
  assert.match(src, /placeholder:text-slate-300/, 'the hint is not faint')
  assert.match(src, /amount!==''&&<span[^>]*>[\s\S]{0,80}?ج\.م/, 'the currency shows beside an empty box')
})
