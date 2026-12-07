// The health screen printed «محمّل 0 عملية» for an audit log nobody had read, ran its probe labels and errors in Latin,
// and showed the built-in review dates without saying they are the app's own copy. Assertions are on behaviour of the
// strings, not on exact Arabic wording beyond the state names.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')
test('the log count waits for the read and its sentence is whole', () => {
  assert.ok(!src.includes('محمّل {log.length} عملية،50'))
  assert.match(src, /logState==='ready'\|\|log\.length>0\?`محمّل \$\{log\.length\} عملية، 50 في الدفعة\.`/)
  assert.match(src, /السجل لسه ما اتقراش، فمفيش عدد محمّل/)
})
test('probe labels and failures carry no endpoint paths, variable names or Latin status words', () => {
  assert.doesNotMatch(src, /probe\('[^']*[A-Za-z/][^']*'/)
  assert.doesNotMatch(src, /new Error\('HTTP/)
  assert.doesNotMatch(src, /FIREBASE_SERVICE_ACCOUNT مش|في Vercel/)
})
test('the review dates say they come from the bundled list', () => {
  assert.match(src, /من قائمة الخدمات المدمجة في التطبيق، مش من نسخة قاعدة البيانات/)
})
