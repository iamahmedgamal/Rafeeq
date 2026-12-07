import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminDesk.jsx', import.meta.url), 'utf8')
test('the support desk prints ticket and reply counts only after their reads succeeded', () => {
  assert.match(src, /listState==='ready'\?<>محمّل \{datedCount\}/)
  assert.match(src, /عدد التذاكر لسه ما اتقرأش/)
  assert.match(src, /threadState==='ready'\?`محمّل \$\{thread\.length\} رد\. `:'الردود لسه ما اتقرأتش\. '/)
})
