import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')

// The one button that reaches every installed app was unlocked by a single click after a review.
test('sending to everyone needs the count typed, not a second click', () => {
  assert.match(src, /typedCount\.trim\(\)!==String\(confirmation\?\.loaded\|\|0\)/, 'confirm stays locked until the count is typed')
  assert.match(src, /aria-label=\{at\('اكتب عدد سجلات الجمهور للتأكيد'\)\}/, 'the review carries the field')
  assert.match(src, /الإرسال لكل المستخدمين محتاج تأكيد مكتوب/, 'and says why')
})

// «كل مستخدمي التطبيق (محمّل 821 سجل جمهور)» read as a total the dashboard does not have.
test('the audience line stops claiming a total it does not have', () => {
  assert.equal(src.includes('كل مستخدمي التطبيق (محمّل'), false, 'the parenthesised sample count is gone from the audience label')
  assert.match(src, /ده مش إجمالي المستخدمين ولا عدد أجهزة ولا تأكيد وصول/, 'the review names what the number is not')
  assert.match(src, /الشاشة مش عارفة إجمالي المستخدمين/, 'the composer says the same')
})

// A filter matching more than the cap sent to the first 500 and said nothing about the rest.
test('a truncated audience says how many were left out, before the review', () => {
  assert.match(src, /matches\.length>targets\.length/, 'the composer compares the match to the cap')
  assert.match(src, /مش هيوصلهم حاجة/, 'and says how many get nothing')
  assert.match(src, /confirmation\.leftOut>0&&<span className="block">\{at\('المجموعة اتقصت عند الحد: \{matched\} مطابق، و\{leftOut\} مش هيوصلهم حاجة[^']*',\{matched:confirmation\.matched,leftOut:confirmation\.leftOut\}\)\}/, 'the review repeats it next to the count')
})
