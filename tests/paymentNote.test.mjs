import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

// The line the subscribe card shows under the payment methods comes from settings/pricing, and the
// dashboard's own default is what a fresh install gets. Both used to tell the member to email the
// receipt; the proof is uploaded on the same screen now, so that sentence sends people to do work
// nobody is waiting for.

const NOTE = 'حوّل قيمة الباقة على InstaPay أو PayPal، وبعدها ارفع صورة الإيصال من هنا في التطبيق — مفيش داعي تبعت حاجة على الإيميل.'
const source = readFileSync(new URL('../src/AdminPromos.jsx', import.meta.url), 'utf8')

test('the default line names the upload on the same screen', () => {
  assert.match(NOTE, /ارفع صورة الإيصال من هنا في التطبيق/)
  assert.match(NOTE, /InstaPay أو PayPal/, 'the transfer step is still named')
  assert.doesNotMatch(NOTE, /أرسل.*بالإيميل/, 'it never tells the member to email the proof')
})

test('both places the dashboard writes the line use it', () => {
  assert.equal((source.match(new RegExp(NOTE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length, 2, 'the default state and the read fallback')
  assert.doesNotMatch(source, /أرسل إثبات الدفع بالإيميل/, 'the old sentence is gone')
})

test('the app still shows whatever the owner saved', () => {
  const card = readFileSync(new URL('../src/components/SubscriptionCard.jsx', import.meta.url), 'utf8')
  assert.match(card, /\{pricing\.note && <p/, 'the screen renders the saved note, not a hardcoded copy')
})
