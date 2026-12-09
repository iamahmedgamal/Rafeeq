import assert from 'node:assert/strict'
import test from 'node:test'
import { generateKeyPairSync } from 'node:crypto'
import { fromFsDoc, toFsDoc } from '../server/_firebaseAdmin.js'

// The auditor's replay, as two real files: the same receipt saved at JPEG q92 and at q55.
// Two files, two digests, one payment.
const RECEIPT_Q92 = 'data:image/jpeg;base64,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'
const RECEIPT_Q55 = 'data:image/jpeg;base64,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'

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: 'example', client_email: 'server@example.test', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) })
process.env.FIREBASE_WEB_API_KEY = 'demo-key'
const promo = (await import('../api/promo.js')).default
const OWNER = 'iamahmedgamal.ag@gmail.com'
const DAY = 86400000

function firestore(seed = {}) {
  const store = new Map(Object.entries(seed))
  const pathOf = url => {
    const clean = String(url).split('?')[0]
    const at = clean.indexOf('/documents/')
    return at < 0 ? '' : clean.slice(at + '/documents/'.length)
  }
  const fetcher = async (url, init = {}) => {
    const u = String(url)
    if (u.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'sa-token', expires_in: 3600 })
    if (u.startsWith('https://identitytoolkit.googleapis.com/')) return Response.json({ users: [{ localId: 'owner-uid', email: OWNER, emailVerified: true }] })
    if (u.includes(':runQuery')) return Response.json([])
    if (u.endsWith(':commit')) {
      const writes = JSON.parse(init.body).writes
      // The real Firestore refuses a create on an existing document; the duplicate path depends on that.
      for (const write of writes) {
        const path = pathOf(write.update.name)
        const exists = store.has(path)
        if (write.currentDocument?.exists === false && exists) return Response.json({ error: { status: 'ALREADY_EXISTS' } }, { status: 409 })
        if (write.currentDocument?.exists === true && !exists) return Response.json({ error: { status: 'NOT_FOUND' } }, { status: 404 })
      }
      for (const write of writes) {
        const path = pathOf(write.update.name)
        store.set(path, { ...(store.get(path) || {}), ...fromFsDoc({ fields: write.update.fields }) })
      }
      return Response.json({})
    }
    const path = pathOf(u)
    if ((init.method || 'GET') === 'PATCH') {
      store.set(path, { ...(store.get(path) || {}), ...fromFsDoc({ fields: JSON.parse(init.body).fields }) })
      return Response.json({})
    }
    const found = store.get(path)
    if (!found) return new Response(null, { status: 404 })
    return Response.json({ fields: toFsDoc(found), updateTime: 'v-' + path })
  }
  return { store, fetcher }
}

async function call(fetcher, body) {
  const original = globalThis.fetch
  globalThis.fetch = fetcher
  try {
    let status = 200
    let payload = {}
    const res = { setHeader() {}, getHeader() {}, status(code) { status = code; return this }, json(value) { payload = value; return this }, end() { return this } }
    await promo({ method: 'POST', headers: { authorization: 'Bearer owner-token', origin: 'http://localhost:8803' }, body }, res)
    return { ...payload, code: status }
  } finally { globalThis.fetch = original }
}

const pricing = { showPlans: true, instapayEnabled: true, paypalEnabled: true, monthlyEgp: 34.99, monthlyUsd: 1.5 }
const proof = extra => ({ action: 'submit_payment_proof', days: 30, method: 'InstaPay (EGP)', amount: 34.99, payerAccount: 'payer@instapay', ...extra })

test('a receipt on its own creates a request, and activates nothing', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })
  const submitted = await call(fetcher, proof({ receiptData: RECEIPT_Q92, submissionId: 'attempt-1' }))
  assert.equal(submitted.code, 200, JSON.stringify(submitted))
  assert.equal(store.get('paymentRequests/' + submitted.requestId).status, 'pending')
  assert.equal(store.has('subscriptions/owner-uid'), false, 'a receipt is not a payment')
  // The owner reads the reference off the receipt and the receiving account, at approval.
  const refused = await call(fetcher, { action: 'admin_review_payment', requestId: submitted.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: '' })
  assert.equal(refused.code, 400, JSON.stringify(refused))
  assert.match(refused.error, /مرجع العملية/)
  assert.equal(store.has('subscriptions/owner-uid'), false, 'no reference, no Pro')
})

test('the same payment re-encoded as a second receipt cannot be activated twice', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })
  const first = await call(fetcher, proof({ receiptData: RECEIPT_Q92, submissionId: 'attempt-1' }))
  const second = await call(fetcher, proof({ receiptData: RECEIPT_Q55, submissionId: 'attempt-2' }))
  assert.equal(first.code, 200, JSON.stringify(first))
  assert.equal(second.code, 200, JSON.stringify(second))
  assert.notEqual(first.requestId, second.requestId, 'two files of one payment arrive as two requests; the reference is what tells them apart')
  const approved = await call(fetcher, { action: 'admin_review_payment', requestId: first.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-778812' })
  assert.equal(approved.code, 200, JSON.stringify(approved))
  const afterFirst = Date.parse(store.get('subscriptions/owner-uid').expiresAt)
  const replayed = await call(fetcher, { action: 'admin_review_payment', requestId: second.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-778812' })
  assert.equal(replayed.code, 409, JSON.stringify(replayed))
  assert.match(replayed.error, /اتعمد قبل كده/)
  assert.equal(store.get('paymentRequests/' + second.requestId).status, 'pending', 'the replay is left untouched')
  assert.equal(Date.parse(store.get('subscriptions/owner-uid').expiresAt), afterFirst, 'one payment, one month')
})

test('an approval with no reference is refused even when a receipt digest is on the request', async () => {
  const { store, fetcher } = firestore({ 'paymentRequests/PAY-NOREF': { uid: 'owner-uid', days: 30, status: 'processing', method: 'InstaPay (EGP)', currency: 'EGP', amount: 34.99, receiptDigest: 'a'.repeat(64) } })
  const refused = await call(fetcher, { action: 'admin_review_payment', requestId: 'PAY-NOREF', decision: 'activate', confirmedTransfer: true, verifiedReference: '' })
  assert.equal(refused.code, 400)
  assert.equal(store.has('subscriptions/owner-uid'), false)
})

test('a refund stops the Pro that payment paid for, in the same commit, and can be undone exactly', async () => {
  const start = Date.now()
  const expiresAt = new Date(start + 300 * DAY).toISOString()
  const { store, fetcher } = firestore({
    'paymentRequests/PAY-R': { uid: 'owner-uid', days: 365, status: 'activated', delivered: true, method: 'InstaPay (EGP)', currency: 'EGP', amount: 299.99, txRef: 'REF-1' },
    'subscriptions/owner-uid': { uid: 'owner-uid', tier: 'pro', status: 'active', startsAt: new Date(start - DAY).toISOString(), expiresAt },
    'communityProfiles/owner-uid': { isPro: true, proAppearanceUntil: expiresAt }
  })
  const refunded = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-R', status: 'refunded', reason: 'المبلغ اترجع للعميل' })
  assert.equal(refunded.code, 200, JSON.stringify(refunded))
  const sub = store.get('subscriptions/owner-uid')
  assert.equal(sub.status, 'revoked', 'the refunded year is not left running')
  assert.ok(Date.parse(sub.expiresAt) <= Date.now() + 1000)
  assert.equal(store.get('communityProfiles/owner-uid').isPro, false)
  assert.equal(store.get('paymentRequests/PAY-R').status, 'refunded')
  assert.ok(store.get('paymentRequests/PAY-R').refundRevokedDays > 0, 'the days taken back are on the record')
  const undone = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-R', status: 'activated', reason: 'الاسترداد كان بالغلط', undoRefund: true })
  assert.equal(undone.code, 200, JSON.stringify(undone))
  assert.equal(Date.parse(store.get('subscriptions/owner-uid').expiresAt), Date.parse(expiresAt), 'exactly the term the refund took, not a new one')
  assert.equal(store.get('communityProfiles/owner-uid').isPro, true)
})

test('two payments, one refunded: the other payment keeps its days', async () => {
  const start = Date.now()
  const expiresAt = new Date(start + 60 * DAY).toISOString()
  const { store, fetcher } = firestore({
    'paymentRequests/PAY-2': { uid: 'owner-uid', days: 30, status: 'activated', delivered: true, method: 'InstaPay (EGP)', currency: 'EGP', amount: 34.99, txRef: 'REF-2' },
    'subscriptions/owner-uid': { uid: 'owner-uid', tier: 'pro', status: 'active', expiresAt },
    'communityProfiles/owner-uid': { isPro: true, proAppearanceUntil: expiresAt }
  })
  const refunded = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-2', status: 'refunded', reason: 'واحد من الدفعتين اترجع' })
  assert.equal(refunded.code, 200, JSON.stringify(refunded))
  const sub = store.get('subscriptions/owner-uid')
  assert.equal(sub.status, 'active', 'the other payment is still running')
  assert.equal(Math.round((Date.parse(sub.expiresAt) - start) / DAY), 30, 'exactly the refunded payment\'s days came off the end')
  assert.equal(store.get('communityProfiles/owner-uid').isPro, true)
})

test('a refund that was undone cannot be replayed, and its reference stays spent', async () => {
  const start = Date.now()
  const expiresAt = new Date(start + 300 * DAY).toISOString()
  const { createHash } = await import('node:crypto')
  const referenceKey = createHash('sha256').update(JSON.stringify(['InstaPay (EGP)', 'REF1001'])).digest('hex')
  const { store, fetcher } = firestore({
    'paymentRequests/PAY-R': {
      uid: 'ownerUid', days: 365, status: 'activated', delivered: true, method: 'InstaPay (EGP)', currency: 'EGP',
      amount: 299.99, txRef: 'REF-1001', refundPrevExpiresAt: expiresAt, refundExpiresAt: new Date(start - DAY).toISOString(),
      refundRevokedDays: 300, refundUndoneAt: new Date(start).toISOString()
    },
    'subscriptions/ownerUid': { uid: 'ownerUid', tier: 'pro', status: 'active', startsAt: new Date(start - DAY).toISOString(), expiresAt },
    'communityProfiles/ownerUid': { isPro: true, proAppearanceUntil: expiresAt },
    ['confirmedPaymentReferences/' + referenceKey]: { requestId: 'PAY-R', matchedAt: new Date(start).toISOString() }
  })
  const replay = await call(fetcher, { action: 'admin_review_payment', requestId: 'PAY-R', decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-1001' })
  assert.equal(replay.code, 200, JSON.stringify(replay))
  assert.equal(Date.parse(store.get('subscriptions/ownerUid').expiresAt), Date.parse(expiresAt), 'the term did not move')
  store.set('paymentRequests/PAY-R2', { uid: 'ownerUid', days: 30, status: 'pending', delivered: false, method: 'InstaPay (EGP)', currency: 'EGP', amount: 34.99, txRef: 'REF-1001' })
  const reused = await call(fetcher, { action: 'admin_review_payment', requestId: 'PAY-R2', decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-1001' })
  assert.equal(reused.code, 409, JSON.stringify(reused))
  assert.match(String(reused.error || ''), /اتعمد قبل كده/)
  assert.equal(store.get('paymentRequests/PAY-R2').status, 'pending', 'the second request is untouched')
  assert.equal(Date.parse(store.get('subscriptions/ownerUid').expiresAt), Date.parse(expiresAt), 'and no days were added')
})
