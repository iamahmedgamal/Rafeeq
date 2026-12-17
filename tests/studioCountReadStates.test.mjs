import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the profile-assets version count is not printed before the history read lands', () => {
  const src = read('src/admin/AdminProfileAssets.jsx')
  // the sentence carries the same gate the cards studio already uses: ready, or rows already on screen
  assert.match(src, /\{\(historyState==='ready'\|\|history\.length>0\)&&<p className="text-xs" title=\{at\('15 في الدفعة[^']*'\)\}>\{at\('محمّل \{n\} إصدار\.',\{n:history\.length\}\)\}/)
  // and no bare copy of the count sentence is left anywhere in the file
  assert.equal((src.match(/محمّل \{n\} إصدار\.',\{n:history\.length\}/g) || []).length, 1)
  // the loading and failed states keep their own words next to it
  assert.match(src, /لسه ما اتقرأش: تاريخ الإصدارات/)
  assert.match(src, /التاريخ ما اتحمّلش\. النتائج السابقة والمؤشر محفوظين/)
})
