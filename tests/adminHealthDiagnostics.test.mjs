// The data-quality card used to print the validator's own English lines into the Arabic list, five of them, with
// no count and no way to tell how many more there were. The screen says the number; the code is the detail.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('the health screen counts the diagnostics instead of printing them into the Arabic flow', () => {
  const source = readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')
  assert.ok(!source.includes("dataIssues.slice(0,5).map"), 'the raw issue lines are not printed inline')
  assert.ok(!source.includes("dataWarnings.slice(0,5).map"), 'nor the raw warning lines')
  assert.match(source, /\{dataIssues\.length\} ملاحظة هيكلية محتاجة معالجة/, 'issues are a count in Arabic')
  assert.match(source, /\{dataWarnings\.length\} تحذير هيكلي/, 'warnings are a count in Arabic')
  assert.match(source, /عرض تفاصيل الفحص/, 'the detail is behind a disclosure')
  assert.match(source, /showDataDetail&&<div className="space-y-1" dir="ltr">/, 'and the code keeps its own direction')
})
