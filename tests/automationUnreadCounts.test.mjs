import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminAutomation.jsx', import.meta.url), 'utf8')
test('the run-log count prints a number only after the log was read', () => {
  assert.match(src, /historyState==='ready'\?`محمّل \$\{runs\.length\} تشغيل، 25 في الدفعة\. `/)
  assert.match(src, /'السجل ما اتقرأش، فمفيش عدد محمّل\. '/)
  assert.match(src, /'السجل لسه ما اتقرأش، فمفيش عدد محمّل\. '/)
})
