import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// A text field is a tap target. The panel's buttons went to 44 while its fields stayed at 40, which reads as nobody
// looked: every field class the panel shares is 44 on a phone now.
test('the shared field class is 44 tall', () => {
  const ui = read('src/admin/ui.jsx')
  assert.match(ui, /export const inputCls = 'h-11 w-full/, 'inputCls is 44')
  assert.ok(!/inputCls = 'h-10/.test(ui), 'no 40px field class left')
})

// The settings screens get their field and button classes from Admin.jsx, so the fix has to land there too or half
// the panel keeps a 36px field.
test('the settings field and button classes are 44 tall', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /const inp='min-h-11 w-full rounded-xl/, 'the settings field is 44')
  assert.match(admin, /const btn='min-h-11 rounded-xl/, 'the settings button is 44')
})
