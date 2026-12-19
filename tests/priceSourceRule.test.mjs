// A price typed by hand on أسعار الخدمات went in with any non-empty text as its source, so «الجريدة الرسمية» was
// enough to change a number a user then reads as a fee. The service editor already refuses a fee change without an
// openable https link; this screen is the dedicated price editor, so it now applies the same rule and says it
// before the number is stored, not after.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { priceSourceError } from '../src/admin/servicePricePatch.js'

const source = readFileSync(new URL('../src/AdminPrices.jsx', import.meta.url), 'utf8')

test('a price change needs a link anyone can open', () => {
  assert.equal(priceSourceError('https://example.gov.eg/tariffs'), '')
  for (const value of ['الجريدة الرسمية', 'www.example.com', 'http://example.com', 'https://user:pass@example.com', '', '   ', null, undefined]) {
    const message = priceSourceError(value)
    assert.ok(message, `${value} is refused`)
    assert.match(message, /رابط HTTPS للمصدر/, 'and the message says what is missing')
    assert.doesNotMatch(message.replace(/HTTPS/g, ''), /[A-Za-z]/, 'in Arabic, with only the HTTPS acronym the rest of the copy already uses')
  }
})

test('the screen refuses the bare name before it opens the review, and says why', () => {
  assert.match(source, /const sourceError=priceSourceError\(src\)\n    if\(sourceError\)\{say\(at\(sourceError\)\);return\}/, 'the price screen asks the rule before it stages a review')
  assert.match(source, /role=\{st\.tone==='error'\?'alert':'status'\}/, 'and the refusal is announced as a refusal, not as a saved change')
  assert.ok(!source.includes("if(!src.trim()||changed.some(entry=>!entry.price))"), 'a non-empty name no longer passes')
  assert.match(source, /placeholder=\{at\('رابط HTTPS للمصدر \(https:\/\/…\)'\)\}/, 'the field asks for a link')
  assert.match(source, /المصدر رابط HTTPS يفتح، مش اسم جهة/, 'and the line under it says why a name is not enough')
})

test('the log count waits for the read and its sentence is whole', () => {
  assert.ok(!source.includes('محمّل {log.length} تغيير،30في الدفعة'), 'the broken count sentence is gone')
  assert.match(source, /\{historyState==='ready'&&<p className="text-xs" title=/, 'a read log counts what it holds')
  // Changed 2026-12-09: the sentence carried a fixed «تغيير» for every count, so two changes read «محمّل 2 تغيير».
  // It now counts the word too. The guard keeps its meaning: the count waits for the read and is the whole visible line.
  assert.match(source, /\{at\('محمّل \{word\}',\{word:changeWord\(log\.length,lang\)\}\)\}/, 'and the count is the whole visible line')
})

test('a list cut to six rows says it is cut', () => {
  assert.match(source, /loadState==='ready'&&!onlyUnconfirmed&&reviewList\.length>6&&<p[^>]*>\{at\('أول 6 من \{total\} — الزرار فوق بيعرض اللي محتاجة تحقق بس\.',\{total:reviewList\.length\}\)\}/, 'the review grid discloses the cut')
})

test('a failed services read does not present built-in prices as the stored ones', () => {
  assert.match(source, /loadState!=='ready'\?at\('\{name\} · الرسوم مش مقروءة',\{name:x\.name\}\)/, 'the select says the prices were not read')
  assert.match(source, /\{loadState==='ready'&&fees\.map\(/, 'the fee rows only render from a read')
  assert.match(source, /الرسوم المخزّنة مش مقروءة، والحفظ مقفول لحد ما القراءة تنجح/, 'and the card says why it has no numbers')
  assert.match(source, /حالة المراجعة مش مقروءة. جرّب «تحديث البيانات» فوق/, 'the review grid does not show built-in dates as a read review state')
})
