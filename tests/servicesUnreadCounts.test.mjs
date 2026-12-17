import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminServices.jsx', import.meta.url), 'utf8')
test('the service history count prints a number only after the copies were read', () => {
  assert.match(src, /\{historyState==='ready'\?at\('محمّل \{count\} نسخة',\{count:history\.entries\.length\}\)/)
  assert.match(src, /'النسخ ما اتقرأتش، فمفيش عدد'/)
  assert.match(src, /'النسخ لسه ما اتقرأتش'/)
})
test('the service list empty sentence and its loading line are separate states', () => {
  assert.match(src, /state==='ready'&&!rows\.length&&<p>\{at\('مفيش سجلات سحابية\./)
  assert.match(src, /state==='loading'&&<p role="status">\{at\('جاري تحميل الخدمات من الخادم…'\)\}<\/p>/)
})
