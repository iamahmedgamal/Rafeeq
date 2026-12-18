// The data-quality card used to print the validator's own English lines into the Arabic list, five of them, with
// no count and no way to tell how many more there were. The screen says the number; the code is the detail.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('the health screen counts the diagnostics instead of printing them into the Arabic flow', () => {
  const source = readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')
  assert.ok(!source.includes("dataIssues.slice(0,5).map"), 'the raw issue lines are not printed inline')
  assert.ok(!source.includes("dataWarnings.slice(0,5).map"), 'nor the raw warning lines')
  // 18 Dec: Muse's v4 wraps the count in fmtNum so the digits localise; the guarantee is that the screen names the
  // number of issues in Arabic, which it still does.
  assert.match(source, /at\('\{n\} ملاحظة هيكلية محتاجة معالجة[^']*',\{n:(?:fmtNum\()?dataIssues\.length/, 'issues are a count in Arabic')
  // The card names the distinct unpublished values and the row total separately: one row per service made the row
  // count look like the number of places. The number is still on the screen in Arabic, and the raw lines stay behind
  // the disclosure asserted below.
  assert.match(source, /at\('\{n\} قيمة مش منشورة[^']*',\{n:(?:fmtNum\()?dataWarningSummary\.distinct/, 'warnings are a count in Arabic')
  assert.match(source, /rows:fmtNum\(dataWarningSummary\.rows,lang\)/, 'and the row total is named as rows')
  assert.match(source, /\{dataWarningText\}/, 'the sentence comes from the summary module, not from the raw list')
  assert.match(source, /عرض تفاصيل الفحص/, 'the detail is behind a disclosure')
  assert.match(source, /showDataDetail&&<div className="space-y-1" dir="ltr">/, 'and the code keeps its own direction')
})
