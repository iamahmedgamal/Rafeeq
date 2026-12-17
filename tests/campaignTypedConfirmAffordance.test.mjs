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

test('the confirmation field shows the shape of the answer', () => {
  assert.match(src, /placeholder=\{String\(confirmation\.loaded\|\|0\)\}/, 'the field carries the expected number as its placeholder')
})

test('a wrong number says it is wrong instead of leaving the button dead in silence', () => {
  assert.match(src, /typedCount\.trim\(\)!==String\(confirmation\.loaded\|\|0\)&&<span className="block font-bold text-rose-600">\{at\('الرقم المكتوب مش مطابق\. المطلوب \{loaded\}\.',\{loaded:confirmation\.loaded\|\|0\}\)\}<\/span>/, 'a mismatch is named')
})
