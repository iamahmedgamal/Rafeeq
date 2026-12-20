import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')

// On the deployed screen the confirm button was disabled and nothing said why: no sentence pointed at what unlocks it,
// the field was a bare rectangle, and typing a wrong number left the button dead with no explanation. A person who has
// never sent a campaign read the number to type, then met a dead primary button.
test('the review says what unlocks the confirm button', () => {
  assert.match(src, /at\('الإرسال لكل المستخدمين محتاج تأكيد مكتوب: اكتب عدد سجلات الجمهور المحمّلة \(\{loaded\}\) في الخانة الجاية\. زرار تأكيد الإرسال هيفضل مقفول لحد ما الرقم يطابق\.',\{loaded:confirmation\.loaded\|\|0\}\)/, 'the instruction names the button and its condition')
  assert.equal(/المحمّلة \(\{confirmation\.loaded\|\|0\}\) تحت\./.test(src), false, 'it no longer points at a field with the vague word "below"')
})

// 20 Dec 2026: the placeholder stopped repeating the number. It printed the same figure a second time, in the Latin
// numeral style, right beside the sentence that already names it in Arabic - two numeral styles for one number on one
// screen. The question is unchanged and it is not about the placeholder: the field says what it wants, it is still the
// one the confirm button reads, and the number to type is named where the person reads it.
test('the confirmation field says what it wants, and the number is named where the person reads it', () => {
  assert.match(src, /aria-label=\{at\('اكتب عدد سجلات الجمهور للتأكيد'\)\}/, 'the field names itself')
  assert.match(src, /value=\{typedCount\}/, 'the typed value is what the confirm button compares')
  assert.equal(/placeholder=\{String\(confirmation\.loaded\|\|0\)\}/.test(src), false, 'the number is not printed a second time in a second numeral style')
  assert.match(src, /اكتب عدد سجلات الجمهور المحمّلة \(\{loaded\}\) في الخانة الجاية/, 'the instruction still names the number to type')
})

test('a wrong number says it is wrong instead of leaving the button dead in silence', () => {
  assert.match(src, /typedCount\.trim\(\)!==String\(confirmation\.loaded\|\|0\)&&<span className="block font-bold text-rose-600">\{at\('الرقم المكتوب مش مطابق\. المطلوب \{loaded\}\.',\{loaded:confirmation\.loaded\|\|0\}\)\}<\/span>/, 'a mismatch is named')
})
