// Main, 10 Dec (item 2): «ردود الذكاء الاصطناعي ممكن تغلط ومش بديل عن طبيب أو محامي.»
// The disclaimer was not too big, it was too long: it said the same thing twice («مولّدة بالذكاء الاصطناعي» and
// «للإرشاد فقط») before reaching the two warnings that matter. It keeps 12px (the floor) and says less.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')
const line = () => { const at = src.indexOf('data-testid="assistant-disclaimer"') >= 0 ? src.indexOf('data-testid="assistant-disclaimer"') : src.indexOf('text-xs leading-4 text-slate-500'); return src.slice(at, src.indexOf('</p>', at)) }

test('the disclaimer says it in one short sentence', () => {
  const l = line()
  assert.match(l, /ردود الذكاء الاصطناعي ممكن تغلط ومش بديل عن طبيب أو محامي\./, 'the agreed wording is what renders')
  assert.ok(!l.includes('مولّدة'), 'the doubled wording is gone')
  assert.ok(!l.includes('للإرشاد فقط'), 'and so is the second copy of the same idea')
})

test('both warnings survive: it can be wrong, and it is not a doctor or a lawyer', () => {
  const l = line()
  assert.match(l, /ممكن تغلط/, 'it can be wrong')
  assert.match(l, /مش بديل عن طبيب أو محامي/, 'and it is not a substitute for a doctor or a lawyer')
  assert.match(l, /AI answers can be wrong\. Not a substitute for a doctor or a lawyer\./, 'the English line says the same two things')
})

test('the size did not change: it stays on the 12px step', () => {
  const l = line()
  assert.match(l, /text-xs/, '12px, the app floor')
  assert.ok(!/text-\[1[01](\.\d+)?px\]/.test(l), 'nothing below the floor')
})
