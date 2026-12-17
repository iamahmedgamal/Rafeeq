import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminDesk.jsx', import.meta.url), 'utf8')
test('the support desk prints ticket and reply counts only after their reads succeeded', () => {
  assert.match(src, /listState==='ready'\?loadedLine:at\('عدد التذاكر لسه ما اتقرأش\. '\)/)
  assert.match(src, /const loadedLine=at\(datedCount===2\?'محمّل \{dated\} تذكرتين مؤرّخة\{undated\}\. المطابق \{matching\}\. '/)
  assert.match(src, /عدد التذاكر لسه ما اتقرأش/)
  // Changed 2026-12-09: the desk now says «محمّل 8 ردود» where it used to say «محمّل 8 رد», because the reply
  // count carried the wrong Arabic plural for every count above two (Main's desk fixture review). The guard keeps
  // its meaning: the count prints only when threadState is ready, and the unread case still says «الردود لسه ما اتقرأتش».
  assert.match(src, /threadState==='ready'\?at\('محمّل \{replies\}\. ',\{replies:repliesLabel\(thread\.length,lang\)\}\):at\('الردود لسه ما اتقرأتش\. '\)/)
})
