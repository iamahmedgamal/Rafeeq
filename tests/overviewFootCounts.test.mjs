import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

// 18 Dec 2026: the closing "loaded / total" line this file used to assert was removed by the filler cleanup
// (cd385cb9, "remove repeated descriptions/summaries"). The rule it protected did not go with it: a count that was
// never read is named («لسه»), never printed as a dash and never shown as a zero. The counts now live on the
// sample footnote and the accounts line, and both take their numbers through fmtNum, which is the one place that
// names an unread value. These assertions follow the rule to where the counts are, instead of pinning a sentence
// that is gone on purpose.
test('the closing counts name an unread source instead of printing a dash', () => {
  assert.match(src, /at\('النسب على عينة \{loaded\} سجل محمّل من \{total\} — مش على كل السجلات\.', \{ loaded: fmtNum\(users\.length\), total: fmtNum\(d\.st\?\.usersTotal \?\? null, lang\) \}\)/, 'the sample footnote names both counts through fmtNum')
  assert.match(src, /at\('\{limited\}\{total\} حساب محمّل · \{linked\} متعدد الطرق\./, 'the accounts line names its counts')
})

test('no bare fmtNum(null) dash is left in the closing line', () => {
  assert.doesNotMatch(src, /سجلات التطبيق المحمّلة: \{fmtNum\(d\.usersLoaded\?users\.length:null\)\}/)
})
