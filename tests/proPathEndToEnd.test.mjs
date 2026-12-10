import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { fromFsDoc, toFsDoc } from '../server/_firebaseAdmin.js'

// The Pro path as one walk: the member pays, sends the proof, the owner approves from the dashboard,
// the Pro lands on the account and the member is told. Each test below holds one link of that chain
// or one property of it: nothing half-written, one payment counted once, a refund undone exactly.

const RECEIPT_A = 'data:image/jpeg;base64,' + Buffer.from('receipt-a-' + 'x'.repeat(64)).toString('base64')
const RECEIPT_B = 'data:image/jpeg;base64,' + Buffer.from('receipt-b-' + 'y'.repeat(64)).toString('base64')

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: 'example', client_email: 'server@example.test', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) })
process.env.FIREBASE_WEB_API_KEY = 'demo-key'
const promo = (await import('../api/promo.js')).default
const OWNER = 'iamahmedgamal.ag@gmail.com'
const DAY = 86400000

function firestore(seed = {}) {
  const store = new Map(Object.entries(seed))
  const commits = []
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
      commits.push(writes.map(w => pathOf(w.update.name)))
      // The real Firestore refuses a create on a document that is already there, and refuses the whole
      // commit: no write of a failed commit survives, which is what keeps a half-activated request off the account.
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
  return { store, fetcher, commits }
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
// The server normalises the reference before it is hashed: uppercase, no spaces, no hyphens.
const cleanRef = reference => reference.normalize('NFKC').trim().toUpperCase().replace(/[\s-]/g, '')
const referenceKey = reference => createHash('sha256').update(JSON.stringify(['InstaPay (EGP)', cleanRef(reference)])).digest('hex')

test('the whole path: proof in, owner approves, Pro lands and the member is told', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })

  // 1. The member sends the proof.
  const submitted = await call(fetcher, proof({ receiptData: RECEIPT_A, submissionId: 'attempt-1' }))
  assert.equal(submitted.code, 200, JSON.stringify(submitted))
  const requestId = submitted.requestId
  const request = store.get('paymentRequests/' + requestId)
  assert.equal(request.status, 'pending', 'a proof opens a request for review')
  assert.equal(request.delivered, false)
  assert.equal(request.hasReceipt, true, 'the dashboard knows a receipt came with it')
  assert.ok(store.get('paymentReceipts/' + requestId)?.data, 'the picture itself is kept for the owner to read')
  assert.equal(store.has('subscriptions/owner-uid'), false, 'a receipt is not a payment')

  // 2. The owner approves it, reading the reference off the transfer.
  const approved = await call(fetcher, { action: 'admin_review_payment', requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-889900' })
  assert.equal(approved.code, 200, JSON.stringify(approved))

  // 3. Every effect of that approval, and all of them from one commit.
  const sub = store.get('subscriptions/owner-uid')
  assert.equal(sub.tier, 'pro')
  assert.equal(sub.status, 'active')
  assert.equal(Math.round((Date.parse(sub.expiresAt) - Date.now()) / DAY), 30, 'the thirty days the payment bought')
  assert.equal(store.get('communityProfiles/owner-uid').isPro, true)
  assert.equal(store.get('confirmedPaymentReferences/' + referenceKey('REF-889900')).requestId, requestId, 'the reference is spent on this request')
  const message = store.get('messages/payment_' + requestId)
  assert.deepEqual(message.toUids, ['owner-uid'], 'the member is told')
  assert.equal(message.kind, 'notification')
  assert.ok(String(message.body || '').length > 0)
  const audit = [...store.keys()].filter(k => k.startsWith('proAuditLogs/'))
  assert.equal(audit.length, 1, 'the decision is on the record')
  const settled = store.get('paymentRequests/' + requestId)
  assert.equal(settled.status, 'activated')
  assert.equal(settled.delivered, true)
  assert.equal(settled.subscriptionExpiresAt, sub.expiresAt)

  const approveCommits = store.get('paymentRequests/' + requestId) && approved.code === 200
  assert.ok(approveCommits)
})

test('the activation lands in one commit: a failed commit leaves no Pro, no message and no spent reference', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })
  const submitted = await call(fetcher, proof({ receiptData: RECEIPT_A, submissionId: 'attempt-1' }))
  const requestId = submitted.requestId
  const broken = async (url, init) => String(url).endsWith(':commit') ? new Response('boom', { status: 500 }) : fetcher(url, init)
  const approved = await call(broken, { action: 'admin_review_payment', requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-889900' })
  assert.notEqual(approved.code, 200, 'an approval that did not commit is not reported as done')
  assert.equal(store.has('subscriptions/owner-uid'), false, 'no Pro without the commit')
  assert.equal(store.has('communityProfiles/owner-uid'), false)
  assert.equal(store.has('messages/payment_' + requestId), false, 'the member is not told about a Pro that is not there')
  assert.equal(store.has('confirmedPaymentReferences/' + referenceKey('REF-889900')), false, 'and the reference is not burned')
  assert.equal(store.get('paymentRequests/' + requestId).status, 'pending', 'the request is still waiting for the owner')
})

test('one approval, one commit: the request, the subscription, the profile, the message and the reference are written together', async () => {
  const { store, fetcher, commits } = firestore({ 'settings/pricing': pricing })
  const submitted = await call(fetcher, proof({ receiptData: RECEIPT_A, submissionId: 'attempt-1' }))
  const before = commits.length
  const approved = await call(fetcher, { action: 'admin_review_payment', requestId: submitted.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-889900' })
  assert.equal(approved.code, 200, JSON.stringify(approved))
  const during = commits.slice(before)
  assert.equal(during.length, 1, 'the approval is one atomic commit')
  const paths = during[0].join(' ')
  for (const expected of ['subscriptions/owner-uid', 'communityProfiles/owner-uid', 'messages/payment_', 'confirmedPaymentReferences/', 'paymentRequests/', 'proAuditLogs/']) {
    assert.ok(paths.includes(expected), `${expected} is in the same commit`)
  }
  assert.ok(store.get('subscriptions/owner-uid'))
})

test('the same proof sent twice is one request, and the member is not shown an error for retrying', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })
  const first = await call(fetcher, proof({ receiptData: RECEIPT_A, submissionId: 'attempt-1' }))
  const again = await call(fetcher, proof({ receiptData: RECEIPT_A, submissionId: 'attempt-2' }))
  assert.equal(first.code, 200, JSON.stringify(first))
  assert.equal(again.code, 200, JSON.stringify(again))
  assert.equal(again.duplicate, true, 'the retry is answered as already on file')
  assert.equal(again.requestId, first.requestId)
  assert.equal([...store.keys()].filter(k => k.startsWith('paymentRequests/')).length, 1, 'one payment, one request')
  assert.equal(store.get('rateLimits/payment_owner-uid').count, 1, 'the retry does not spend one of the day\'s receipts')
})

test('a refunded payment is undone to exactly the term it took, and never to a fresh one', async () => {
  const start = Date.now()
  const expiresAt = new Date(start + 40 * DAY).toISOString()
  const { store, fetcher } = firestore({
    'paymentRequests/PAY-E': { uid: 'owner-uid', days: 30, status: 'activated', delivered: true, method: 'InstaPay (EGP)', currency: 'EGP', amount: 34.99, txRef: 'REF-445566' },
    'subscriptions/owner-uid': { uid: 'owner-uid', tier: 'pro', status: 'active', expiresAt },
    'communityProfiles/owner-uid': { isPro: true, proAppearanceUntil: expiresAt }
  })
  const refunded = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-E', status: 'refunded', reason: 'المبلغ رجع للعميل بالغلط' })
  assert.equal(refunded.code, 200, JSON.stringify(refunded))
  assert.equal(Math.round((Date.parse(store.get('subscriptions/owner-uid').expiresAt) - start) / DAY), 10, 'only the refunded payment\'s days came off')
  const undone = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-E', status: 'activated', reason: 'الاسترداد كان بالغلط' })
  assert.equal(undone.code, 200, JSON.stringify(undone))
  assert.equal(Date.parse(store.get('subscriptions/owner-uid').expiresAt), Date.parse(expiresAt), 'the exact term came back')
  assert.equal(store.get('communityProfiles/owner-uid').isPro, true)
  const twice = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-E', status: 'activated', reason: 'محاولة تانية' })
  assert.notEqual(twice.code, 200, 'the undo cannot be run twice to stack days')
})

test('undoing a refund is refused when the subscription moved after it', async () => {
  const start = Date.now()
  const { store, fetcher } = firestore({
    'paymentRequests/PAY-M': {
      uid: 'owner-uid', days: 30, status: 'refunded', delivered: true, method: 'InstaPay (EGP)', currency: 'EGP', amount: 34.99,
      refundPrevExpiresAt: new Date(start + 30 * DAY).toISOString(),
      refundExpiresAt: new Date(start - DAY).toISOString(),
      refundRevokedDays: 31
    },
    'subscriptions/owner-uid': { uid: 'owner-uid', tier: 'pro', status: 'active', expiresAt: new Date(start + 200 * DAY).toISOString() },
    'communityProfiles/owner-uid': { isPro: true, proAppearanceUntil: new Date(start + 200 * DAY).toISOString() }
  })
  const before = store.get('subscriptions/owner-uid').expiresAt
  const undone = await call(fetcher, { action: 'admin_update_payment', requestId: 'PAY-M', status: 'activated', reason: 'رجّع الأيام' })
  assert.equal(undone.code, 409, JSON.stringify(undone))
  assert.match(undone.error, /اتغيّر بعد الاسترداد/)
  assert.equal(store.get('subscriptions/owner-uid').expiresAt, before, 'the moved term is left alone')
  assert.equal(store.get('paymentRequests/PAY-M').status, 'refunded', 'and the request stays refunded')
})
