import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
test('the campaigns screen prints audience and history counts only after their reads succeeded', () => {
  assert.match(src, /sources\.users==='ready'\?`محمّل \$\{users\.length\} سجل جمهور/)
  assert.match(src, /عدد سجلات الجمهور لسه ما اتقرأش/)
  assert.match(src, /sources\.users==='ready'\?`\$\{targets\.length\} من العينة`:'العينة لسه ما اتقرأتش'/)
  assert.match(src, /historyState==='ready'&&<p className="text-xs" title=/)
  assert.match(src, /محمّل \{hist\.length\} رسالة/)
  assert.match(src, /historyState==='loading'&&<p role="status">جاري تحميل سجل الحملات…/)
  assert.doesNotMatch(src, /x\.toUids\?\.length\|\|0/)
})
