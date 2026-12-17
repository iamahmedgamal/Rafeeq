import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
test('the section count prints only after the published settings were read', () => {
  assert.match(src, /\{at\('أقسام التطبيق بالترتيب'\)\} \{version===null\?<span className="font-normal">\{at\('الترتيب ده مش مقروء من السيرفر، فمفيش عدد'\)\}<\/span>:at\('\(\{count\} قسم\)',\{count:draft\.cards\.length\}\)\}/)
})
test('a failed published-settings read says the values below are not current and locks the fields', () => {
  // 2026-12-09: a failed read used to leave the default values on screen under a sentence that said the values below
  // were not the current ones. The fields now carry an explicit read state and nothing is shown as a value until the
  // read succeeds, so the sentence says what is actually true: nothing is shown below, and the fields are locked.
  assert.match(src, /الإعدادات المنشورة ما اتقرتش، فمفيش قيمة معروضة تحت/)
  assert.match(src, /disabled=\{busy\|\|loading\|\|version===null\|\|!!review\}/)
})
