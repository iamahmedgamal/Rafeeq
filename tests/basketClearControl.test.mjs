// The errands he deleted before a delete could travel are still live documents on the account, and a restore
// brings them back: the basket looks like it fills itself. A row that came down from the account cannot be told
// apart from a row he added (userRestore.js stripDocumentFields), so the only honest way out is to say so once, on
// purpose. 09/12/2026: a second press on the same button is not enough for something that does not come back, so
// the control asks with a sentence in a modal.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the clear control sits in the trips header and asks with a sentence', () => {
  assert.match(app, /data-testid="basket-clear"/, 'the clear control is gone from the trips header')
  assert.match(app, /امسح سلة الحساب/, 'the control no longer says what it deletes')
  assert.ok(!app.includes('فضّي المشاويري'), 'the old label came back')
  assert.ok(!app.includes('متأكد؟ اضغط تاني'), 'the two-press confirm came back')
  assert.match(app, /<ConfirmModal open=\{clearAsk\} danger/, 'the confirm is not the app\'s own modal')
  assert.match(app, /هيتشال كل اللي في السلة على حسابك، ومش هيرجع\./, 'the sentence he approved is not the one shown')
})

test('the control clears the account basket and nothing else', () => {
  const button = (app.match(/<button[^>]*data-testid="basket-clear"[^>]*>/) || [''])[0]
  assert.doesNotMatch(button, /bg-slate-100/, 'the quiet control is back to a filled pill')
  assert.match(app, /const r=await clearBasketNow\(\)/, 'the control no longer clears the account')
  assert.match(app, /if\(r\?\.ok\)\{setTrips\(\[\]\)/, 'the screen keeps the rows after the account lost them')
})
