// The site settings screen said «مفيش نصوص محمّلة، فالحفظ مقفول لحد ما تتحمّل» after a read that succeeded and found
// no stored copy, so it looked like a read that never finished. A failed read has its own alert; a read that found
// nothing says so and says how the save unlocks. A disabled primary button must not be painted like an active one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const ui = readFileSync(new URL('../src/admin/ui.jsx', import.meta.url), 'utf8')
test('an empty stored copy is not described as an unfinished read', () => {
  assert.ok(!admin.includes('مفيش نصوص محمّلة، فالحفظ مقفول لحد ما تتحمّل'))
  assert.match(admin, /القراءة نجحت، بس مفيش نصوص للموقع متخزّنة/)
  assert.match(admin, /settingsReady&&!\[landingTitle/, 'the notice only shows after a landed read')
  assert.match(admin, /!staticLoading&&!settingsReady&&<p role="alert"[^>]*>إعدادات الموقع ما اتحمّلتش/, 'a failed read keeps its own alert')
})
test('empty site copy fields say the site shows its default text', () => {
  assert.equal((admin.match(/placeholder=\{settingsReady\?'مفيش نص مخزّن، الموقع بيعرض النص الافتراضي'/g) || []).length, 2)
})
test('disabled primary buttons are grey, hover included', () => {
  for (const variant of ['primary', 'dark']) {
    const line = ui.split('\n').find(l => l.trim().startsWith(variant + ':'))
    assert.match(line, /disabled:bg-slate-200/)
    assert.match(line, /disabled:hover:bg-slate-200/)
  }
})

test('the website screen has its own button that forces the settings read', () => {
  const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  assert.match(src, /loadStatic\(false,\['settings'\],true\)\}>\{staticLoading\?'جاري القراءة…':'تحديث من السيرفر'/)
})
