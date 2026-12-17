import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
test('the campaigns screen prints audience and history counts only after their reads succeeded', () => {
  assert.match(src, /sources\.users==='ready'\?at\('محمّل \{count\} سجل جمهور\. ',\{count:users\.length\}\)/)
  assert.match(src, /عدد سجلات الجمهور لسه ما اتقرأش/)
  assert.match(src, /sources\.users==='ready'\?at\('\{count\} من العينة',\{count:targets\.length\}\):at\('العينة لسه ما اتقرأتش'\)/)
  assert.match(src, /historyState==='ready'&&<p className="text-xs" title=/)
  assert.match(src, /at\('محمّل \{count\} رسالة',\{count:hist\.length\}\)/)
  assert.match(src, /historyState==='loading'&&<p role="status">\{at\('جاري تحميل سجل الحملات…'\)\}/)
  assert.doesNotMatch(src, /x\.toUids\?\.length\|\|0/)
})
