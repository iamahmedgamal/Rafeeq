import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { transform } from 'esbuild'

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// «بلّغ عن غلطة في المعلومة»: the send handler opens with a silent early return on an empty field, while the
// button stayed enabled. A press then produced no request, no write and no status line, so the reader pressed
// again and nobody could tell whether a blank report had been filed. The button now says it cannot be pressed.

test('the report button is disabled until the field has text', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes('onClick={send} disabled={!t.trim()}'), 'the send button is disabled on an empty field')
  assert.ok(src.includes('disabled:opacity-60'), 'and it looks disabled rather than only behaving that way')
})

test('the silent early return is still there as the last line of defence', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes('const send=async()=>{if(!t.trim())return;'), 'the guard is unchanged')
})

test('no new copy was added: the same three outcomes still answer', () => {
  const src = read('src/App.jsx')
  // The words are unchanged; on 21 Dec the button's copy moved through homeProfileText so the English build can
  // read it, so the pin follows the call instead of the raw literal.
  assert.ok(src.includes('homeProfileText(lang, "إرسال")}'), 'the button still says إرسال')
  assert.ok(src.includes('تم الإرسال، شكراً ليك. هتلاقي الرد في قسم تواصل معانا.'), 'the success line is unchanged')
  assert.ok(src.includes('وصلت لحد البلاغات المتاح النهارده.'), 'the quota line is unchanged')
  assert.ok(src.includes('مقدرناش نوصّل البلاغ دلوقتي.'), 'the failure line is unchanged')
})

test('App.jsx still parses as JSX with the button disabled', async () => {
  await transform(read('src/App.jsx'), { loader: 'jsx' })
})
