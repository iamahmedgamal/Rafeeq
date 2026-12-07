import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
test('the section count prints only after the published settings were read', () => {
  assert.match(src, /أقسام التطبيق بالترتيب \{version===null\?<span className="font-normal">الترتيب ده مش مقروء من السيرفر، فمفيش عدد<\/span>:`\(\$\{draft\.cards\.length\} قسم\)`\}/)
})
test('a failed published-settings read says the values below are not current and locks the fields', () => {
  assert.match(src, /الإعدادات المنشورة ما اتقرتش، فالقيم تحت مش القيم الحالية في التطبيق/)
  assert.match(src, /disabled=\{busy\|\|loading\|\|version===null\|\|!!review\}/)
})
