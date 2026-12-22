// «النجاح الكدّاب»: a 200, or a resolved promise, that the screen reads as "it happened".
//
// Each of these four paths tells the user something about money or about who can still see their
// data. The rule they now share: the answer comes from what the server wrote, not from the transport
// and not from a locally queued write. Every test here fails on the code before the fix.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { verifyWithServer } from '../src/utils/playBilling.js'
// The three helpers are loaded inside their tests, so a tree that does not have them yet fails the
// test that needs it instead of failing the whole file at import time.
const load = (path) => import(path)

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const getIdToken = async () => 'id-token'
const serverSays = (status, body) => async () => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

// 1) Play purchase → «تم تفعيل رفيق Pro»
test('a 200 whose body says the activation failed is a failure, not an active subscription', async () => {
  await assert.rejects(
    () => verifyWithServer('purchase-token', getIdToken, serverSays(200, { ok: false, error: 'الاشتراك مش فعّال حالياً على جوجل بلاي' })),
    /مش فعّال/,
    'the body said no; the screen must not say «تم تفعيل رفيق Pro»',
  )
})

test('a 200 with no expiry is not an activation, so no date is claimed', async () => {
  await assert.rejects(
    () => verifyWithServer('purchase-token', getIdToken, serverSays(200, { ok: true })),
    /تاريخ|اتأكدش/,
    'an activation without the expiry it wrote cannot be shown as «حتى …»',
  )
})

test('a real activation returns what the server wrote', async () => {
  const body = { ok: true, tier: 'pro', packageName: 'Pro', expiresAt: '2027-01-09T00:00:00.000Z', source: 'google_play' }
  assert.deepEqual(await verifyWithServer('purchase-token', getIdToken, serverSays(200, body)), body)
})

test('the redeem path uses the same rule', async () => {
  const { assertPromoActivation } = await load('../src/utils/promoActivation.js')
  assert.throws(() => assertPromoActivation({ ok: false, error: 'تم استنفاد الحد الأقصى لاستخدام الكود' }), /استنفاد/)
  assert.throws(() => assertPromoActivation({ ok: true }), /تاريخ/)
  const good = { ok: true, tier: 'pro', packageName: 'Pro', expiresAt: '2027-01-09T00:00:00.000Z' }
  assert.equal(assertPromoActivation(good), good)
  const pro = read('../src/utils/pro.js')
  assert.ok(pro.includes('assertPromoActivation(data)'), 'redeeming a code has to read the body before reporting success')
  const card = read('../src/components/SubscriptionCard.jsx')
  // The rule is that the card prints a date only when the server sent one, and `untilOf` is what applies it. It now
  // takes the language too, so the assertion follows the call rather than one exact spelling of it (22 Dec 2026).
  assert.ok(/untilOf\(r\?\.expiresAt(?:, lang)?\)/.test(card), 'the card must not print a date the server did not send')
})

// 2) Reply to a payment review → «تم إرسال الاستكمال»
test('a payment reply that the server did not record is not reported as sent', async () => {
  const { submitPaymentReply } = await load('../src/utils/paymentReply.js')
  const reply = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body })
  await assert.rejects(() => submitPaymentReply({ url: '/api/promo', token: 't', requestId: 'r1', round: '1', text: 'x', fetchImpl: reply(200, { ok: false, error: 'الطلب اتقفل' }) }), /اتقفل/)
  await assert.rejects(() => submitPaymentReply({ url: '/api/promo', token: 't', requestId: 'r1', round: '1', text: 'x', fetchImpl: reply(200, {}) }), /ما اتسجلش|تعذر/)
  const good = await submitPaymentReply({ url: '/api/promo', token: 't', requestId: 'r1', round: '1', text: 'x', fetchImpl: reply(200, { ok: true, duplicate: false }) })
  assert.equal(good.ok, true)
  const card = read('../src/components/SubscriptionCard.jsx')
  assert.ok(card.includes('await submitPaymentReply('), 'the card must send the reply through the checked helper')
  assert.equal(card.includes("action:'reply_payment_request'"), false, 'and must not keep its own unchecked fetch')
})

// 3) Revoking a family member → «تم إلغاء صلاحية العضو»
const fakeFirestore = ({ serverMemberUids, offline = false }) => {
  const calls = []
  const api = {
    doc: (db, ...path) => ({ path: path.join('/') }),
    collection: (db, ...path) => ({ path: path.join('/') }),
    arrayRemove: (value) => ({ __remove: value }),
    updateDoc: async (ref, patch) => { calls.push(['updateDoc', ref.path, patch]) },
    addDoc: async (ref, data) => { calls.push(['addDoc', ref.path, data]) },
    getDocFromServer: async () => {
      if (offline) throw new Error('unavailable')
      return { data: () => ({ memberUids: serverMemberUids }) }
    },
  }
  return { api, calls }
}
