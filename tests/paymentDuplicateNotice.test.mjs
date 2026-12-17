import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { generateKeyPairSync } from 'node:crypto'
import { fromFsDoc, toFsDoc } from '../server/_firebaseAdmin.js'
import { duplicateProofText, PROOF_ALREADY_REJECTED, PROOF_ALREADY_CANCELLED, PROOF_ALREADY_FAILED, PROOF_ALREADY_REFUNDED } from '../src/utils/paymentDuplicateText.js'

// A member who uploads the same receipt twice must not be told to wait for a review that already ended in
// a refusal. The earlier request's status travels back with the duplicate answer so the screen can say it.

const RECEIPT = 'data:image/jpeg;base64,' + Buffer.from('receipt-' + 'z'.repeat(64)).toString('base64')

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: 'example', client_email: 'server@example.test', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) })
process.env.FIREBASE_WEB_API_KEY = 'demo-key'
const promo = (await import('../api/promo.js')).default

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
    if (u.startsWith('https://identitytoolkit.googleapis.com/')) return Response.json({ users: [{ localId: 'owner-uid', email: 'iamahmedgamal.ag@gmail.com', emailVerified: true }] })
    if (u.includes(':runQuery')) return Response.json([])
    if (u.endsWith(':commit')) {
      const writes = JSON.parse(init.body).writes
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
const proof = extra => ({ action: 'submit_payment_proof', days: 30, method: 'InstaPay (EGP)', amount: 34.99, payerAccount: 'payer@instapay', receiptData: RECEIPT, ...extra })

test('a settled receipt is said to be settled, in its own word', () => {
  assert.equal(duplicateProofText({ requestId: 'PAY-1', previousStatus: 'rejected' }), PROOF_ALREADY_REJECTED)
  assert.equal(duplicateProofText({ requestId: 'PAY-1', previousStatus: 'cancelled' }), PROOF_ALREADY_CANCELLED)
  assert.equal(duplicateProofText({ requestId: 'PAY-1', previousStatus: 'failed' }), PROOF_ALREADY_FAILED)
  assert.equal(duplicateProofText({ requestId: 'PAY-1', previousStatus: 'refunded' }), PROOF_ALREADY_REFUNDED)
  // Each one says what happened to that request, not what happened to a different one.
  assert.match(PROOF_ALREADY_REJECTED, /اترفض/)
  assert.match(PROOF_ALREADY_CANCELLED, /اتلغى/)
  assert.match(PROOF_ALREADY_FAILED, /فشل/)
  assert.match(PROOF_ALREADY_REFUNDED, /اترجعت مبلغه|اترجّع مبلغه|مبلغه/)
  for (const line of [PROOF_ALREADY_REJECTED, PROOF_ALREADY_CANCELLED, PROOF_ALREADY_FAILED, PROOF_ALREADY_REFUNDED]) {
    assert.doesNotMatch(line, /متسجل بالفعل/, 'a settled receipt is never called merely on file')
    assert.match(line, /الإيصال ده اتقدّم قبل كده/)
  }
  assert.match(PROOF_ALREADY_REJECTED, /ارفع إيصال جديد أو كلّم الدعم/)
  assert.match(PROOF_ALREADY_CANCELLED, /ارفع إيصال جديد أو كلّم الدعم/)
  assert.match(PROOF_ALREADY_FAILED, /ارفع إيصال جديد أو كلّم الدعم/)
  assert.match(PROOF_ALREADY_REFUNDED, /ارفع إيصال جديد/)
})

test('a request still waiting keeps the calm line', () => {
  for (const status of ['pending', 'processing', 'needs_info', '']) {
    const text = duplicateProofText({ requestId: 'PAY-7', previousStatus: status })
    assert.equal(text, 'الطلب (PAY-7) متسجل بالفعل. تابع حالته من طلباتي.', status)
  }
})

test('the server hands the earlier status back with the duplicate answer', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })
  const submitted = await call(fetcher, proof({ submissionId: 'attempt-1' }))
  assert.equal(submitted.code, 200, JSON.stringify(submitted))
  const refused = await call(fetcher, { action: 'admin_review_payment', requestId: submitted.requestId, decision: 'reject' })
  assert.equal(refused.code, 200, JSON.stringify(refused))
  assert.equal(store.get('paymentRequests/' + submitted.requestId).status, 'rejected')
  const again = await call(fetcher, proof({ submissionId: 'attempt-2' }))
  assert.equal(again.code, 200, JSON.stringify(again))
  assert.equal(again.duplicate, true)
  assert.equal(again.previousStatus, 'rejected', 'the app is told the request it already has was refused')
  assert.equal(duplicateProofText({ requestId: again.requestId, previousStatus: again.previousStatus }), PROOF_ALREADY_REJECTED)
})

test('a refunded payment comes back as refunded, not as still under review', async () => {
  const { store, fetcher } = firestore({ 'settings/pricing': pricing })
  const submitted = await call(fetcher, proof({ submissionId: 'attempt-1' }))
  const approved = await call(fetcher, { action: 'admin_review_payment', requestId: submitted.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'REF-556677' })
  assert.equal(approved.code, 200, JSON.stringify(approved))
  const refunded = await call(fetcher, { action: 'admin_update_payment', requestId: submitted.requestId, status: 'refunded', reason: 'المبلغ رجع للعميل' })
  assert.equal(refunded.code, 200, JSON.stringify(refunded))
  assert.equal(store.get('paymentRequests/' + submitted.requestId).status, 'refunded')
  const again = await call(fetcher, proof({ submissionId: 'attempt-2' }))
  assert.equal(again.duplicate, true)
  assert.equal(again.previousStatus, 'refunded')
  assert.equal(duplicateProofText({ requestId: again.requestId, previousStatus: again.previousStatus }), PROOF_ALREADY_REFUNDED)
})

test('a receipt that is still waiting comes back as waiting', async () => {
  const { fetcher } = firestore({ 'settings/pricing': pricing })
  const submitted = await call(fetcher, proof({ submissionId: 'attempt-1' }))
  const again = await call(fetcher, proof({ submissionId: 'attempt-2' }))
  assert.equal(again.duplicate, true)
  assert.equal(again.previousStatus, 'pending')
})

test('the app and the API carry the status through', () => {
  const card = readFileSync(new URL('../src/components/SubscriptionCard.jsx', import.meta.url), 'utf8')
  assert.match(card, /duplicateProofText\(\{ requestId: j\.requestId, previousStatus: j\.previousStatus, lang \}\)/)
  assert.doesNotMatch(card, /j\.duplicate \? `الطلب \(\$\{j\.requestId\}\) متسجل بالفعل/)
  const api = readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
  assert.match(api, /previousStatus: result\.previousStatus \|\| ''/)
})
