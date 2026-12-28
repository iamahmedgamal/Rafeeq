import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { notifyOwnersOfProof, PAYMENT_OWNER_EMAILS } from '../server/_paymentAlerts.js'
import { unannouncedAged } from '../src/admin/paymentMetrics.js'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('granting Pro needs the owner, not a permission', () => {
  const src = read('api/promo.js')
  const block = src.slice(src.indexOf("if (action === 'admin_extend')"))
  const head = block.slice(0, block.indexOf('const { uid, addDays'))
  assert.match(head, /staff\.role !== 'owner'/)
  assert.match(head, /403/)
})

test('a transfer already used on another request says so, instead of asking the admin to refresh', () => {
  const src = read('server/_paymentReview.js')
  assert.match(src, /confirmedPaymentReferences/)
  assert.match(src, /اتعمد قبل كده في طلب تاني/)
  assert.ok(src.indexOf('alreadyUsed') < src.indexOf('const committed = await fetch'))
  // and the generic message survives only as the fallback for a genuine race
  assert.match(src, /تعذر اعتماد القرار/)
})

test('a request with no receipt is marked before it is activated, not after', () => {
  const src = read('src/AdminPromos.jsx')
  assert.match(src, /مفيش إيصال مرفق على الطلب ده/)
  assert.match(src, /هتفعّله على المرجع اللي هتكتبه/)
})

test('receipt-only Pro form sends no transaction-number field and keeps a required receipt', () => {
  const src = read('src/components/SubscriptionCard.jsx')
  const promo = read('api/promo.js')
  assert.doesNotMatch(src, /txRef|setTxRef|رقم عملية التحويل|رقم العملية المرجعي/)
  assert.match(src, /if \(!receiptData\)/)
  // The size verdict comes after the shrink, not before it: a phone photo is 2-4 MB and has to be accepted.
  assert.match(src, /const data = await compressReceiptImage\(file\)/)
  assert.match(src, /بعد الضغط، حجم الإيصال لسه/)
  assert.doesNotMatch(src, /file\.size > 1000000/)
  assert.match(promo, /if \(!cleanReceipt\).*ارفق صورة إيصال أو PDF صالح/)
  assert.doesNotMatch(promo, /اكتب رقم عملية صحيح من الإيصال/)
  // Ahmed, 17 December 2026: the mailto fallback and its «لا تنس كتابة حساب إنستا باي» line came off the form, so
  // the guard now pins the absence of any mail path instead of one sentence. Everything above still holds: no
  // transaction-number field, the receipt is required, and the size verdict comes after the shrink.
  assert.doesNotMatch(src, /mailto:/)
  assert.doesNotMatch(src, /لا تنس كتابة حساب إنستا باي المحول منه وإرفاق الإيصال.*رقم/)
})

test('the user is told review is manual and that they will be told when it is done', () => {
  const src = read('src/components/SubscriptionCard.jsx')
  // Re-pinned 2026-12-20: the sentence now tells the user where the outcome appears instead of promising a message:
  // «المراجعة يدوية، وحالة الطلب بتظهر في «باقات Pro» أول ما تفتح التطبيق». The promise this line protects is that the
  // user is told the review is manual and is told how they will learn the result, so it pins that sentence, and the
  // line below still forbids a promised turnaround.
  assert.match(src, /المراجعة يدوية، وحالة الطلب بتظهر في «باقات Pro» أول ما تفتح التطبيق/)
  assert.ok(!/خلال \d+ (ساعة|يوم)/.test(src), 'no promised turnaround time')
})

test('a new proof notifies the owners, and a failure there never fails the submission', async () => {
  const calls = []
  const fetcher = async (url, options = {}) => {
    calls.push({ url, options })
    if (String(url).endsWith(':runQuery')) {
      const email = JSON.parse(options.body).structuredQuery.where.fieldFilter.value.stringValue
      return { ok: true, json: async () => [{ document: { fields: { uid: { stringValue: 'uid-' + email.split('@')[0] } } } }] }
    }
    return { ok: true, json: async () => ({}) }
  }
  const result = await notifyOwnersOfProof({ base: 'https://fs.test', projectId: 'p', headers: {}, requestId: 'PAY-1', email: 'user@example.test', planLabel: 'شهري', amount: 34.99, currency: 'EGP', fetcher })
  assert.equal(result.notified, PAYMENT_OWNER_EMAILS.length)
  const commit = calls.find(call => String(call.url).endsWith(':commit'))
  const writes = JSON.parse(commit.options.body).writes
  assert.equal(writes.length, PAYMENT_OWNER_EMAILS.length)
  assert.ok(writes.every(write => JSON.stringify(write).includes('toUids')))
  // a broken lookup is a missing alert, never a thrown error on the payment path
  const broken = async () => { throw new Error('offline') }
  assert.deepEqual(await notifyOwnersOfProof({ base: 'https://fs.test', projectId: 'p', headers: {}, requestId: 'PAY-2', email: '', fetcher: broken }), { notified: 0 })
})

test('the submission path calls the alert after the request is written', () => {
  const src = read('server/_paymentSubmission.js')
  assert.ok(src.indexOf('notifyOwnersOfProof({') > src.indexOf('if (written.ok)'))
  assert.ok(src.indexOf('notifyOwnersOfProof({') < src.indexOf('return { status: 200, requestId }'))
})

test('an alert that never landed shows up on the health screen instead of staying silent', () => {
  const rows = [
    { status: 'pending', alertedCount: 0 },
    { status: 'processing' },
    { status: 'pending', alertedCount: 2 },
    { status: 'activated', alertedCount: 0 },
    { status: 'needs_info', alertedCount: -1 }
  ]
  assert.equal(unannouncedAged(rows), 3)
  assert.equal(unannouncedAged(null), 0)
  const health = read('src/AdminHealth.jsx')
  assert.match(health, /unannouncedAged/)
  assert.match(health, /agedUnannounced/)
  const card = read('src/admin/AgedPaymentsStatus.jsx')
  assert.match(card, /مالهمش إشعار مسجّل للمالك/)
})

test('the submission records whether the alert reached anyone', () => {
  const src = read('server/_paymentSubmission.js')
  assert.match(src, /alertedCount/)
  assert.match(src, /updateMaskQuery\(\['alertedCount', 'alertedAt'\]\)/)
})
