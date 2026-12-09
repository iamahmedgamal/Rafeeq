import assert from 'node:assert/strict'
import test from 'node:test'
import { paymentSubmissionKey, savePaymentSubmission } from '../server/_paymentSubmission.js'
import { fromFsDoc, toFsDoc } from '../server/_firebaseAdmin.js'

const proof = { uid: 'u1', method: 'InstaPay (EGP)', txRef: 'REF-1', payerAccount: 'Payer', days: 30, amount: 49, submissionId: 'attempt-1', createdAt: '2026-11-20T10:00:00Z' }

test('payment references are idempotent across attempts for the same account and method', () => {
  assert.equal(paymentSubmissionKey(proof), paymentSubmissionKey({ ...proof, txRef: 'ref-1 ', submissionId: 'retry-2' }))
  assert.notEqual(paymentSubmissionKey(proof), paymentSubmissionKey({ ...proof, uid: 'u2' }))
  const noReference = { ...proof, txRef: '' }
  assert.notEqual(paymentSubmissionKey(noReference), paymentSubmissionKey({ ...noReference, submissionId: 'new-attempt' }))
  assert.equal(paymentSubmissionKey({ ...noReference, submissionId: '' }), paymentSubmissionKey({ ...noReference, submissionId: '', createdAt: '2026-11-20T13:00:00Z' }))
})

test('concurrent payment retries create exactly one pending request', async () => {
  const rows = new Map()
  const fetcher = async (url, options) => {
    const key = url.split('?')[0]
    if (options.method !== 'PATCH') return Response.json(rows.get(key))
    assert.match(url, /currentDocument.exists=false/)
    if (rows.has(key)) return Response.json({ error: { status: 'ALREADY_EXISTS' } }, { status: 409 })
    rows.set(key, JSON.parse(options.body))
    return Response.json({})
  }
  const args = { base: 'https://firestore.test/documents', headers: {}, proof, fetcher }
  const [first, retry] = await Promise.all([savePaymentSubmission(args), savePaymentSubmission(args)])
  assert.equal(first.requestId, retry.requestId)
  assert.equal(retry.duplicate, true)
  assert.equal(rows.size, 1)
  assert.equal([...rows.values()][0].fields.status.stringValue, 'pending')
  const changed = await savePaymentSubmission({ ...args, proof: { ...proof, days: 90, amount: 129 } })
  assert.equal(changed.status, 409)
})

test('receipt data stays in a separate server-only document in the same commit', async () => {
  const result = await savePaymentSubmission({
    base:'https://example.test/documents',headers:{},projectId:'isolated',proof:{...proof,receiptData:'fixture-receipt'},
    fetcher:async (url, init) => {
      if (url.includes('/rateLimits/')) return new Response(null,{status:404})
      assert.equal(url,'https://example.test/documents:commit')
      const {writes}=JSON.parse(init.body)
      assert.equal(writes.length,3)
      assert.equal(writes[0].update.fields.receiptData,undefined)
      assert.deepEqual(writes[0].update.fields.hasReceipt,{booleanValue:true})
      assert.match(writes[1].update.name,/\/paymentReceipts\//)
      assert.deepEqual(writes[1].update.fields.data,{stringValue:'fixture-receipt'})
      assert.deepEqual(writes[1].currentDocument,{exists:false})
      assert.match(writes[2].update.name,/\/rateLimits\/payment_/)
      return Response.json({})
    }
  })
  assert.equal(result.status,200)
})

// The app form is receipt only, so the reference arrives at approval, not here. What the server can see at
// submission is the receipt itself: submissionId is chosen by the client, and a fresh one carrying the same
// image used to open a second pending request for a payment that had already been sent.
test('the same receipt is one request even when the attempt id is new', () => {
  const withReceipt = { ...proof, txRef: '', receiptData: 'data:image/jpeg;base64,YQ==' }
  assert.equal(paymentSubmissionKey(withReceipt), paymentSubmissionKey({ ...withReceipt, submissionId: 'brand-new-id' }))
  assert.equal(paymentSubmissionKey(withReceipt), paymentSubmissionKey({ ...withReceipt, submissionId: '' }))
  assert.notEqual(paymentSubmissionKey(withReceipt), paymentSubmissionKey({ ...withReceipt, receiptData: 'data:image/jpeg;base64,Yg==' }))
  assert.notEqual(paymentSubmissionKey(withReceipt), paymentSubmissionKey({ ...withReceipt, method: 'PayPal (USD)' }))
  assert.notEqual(paymentSubmissionKey(withReceipt), paymentSubmissionKey({ ...withReceipt, uid: 'u2' }))
  // No receipt at all: the attempt id is all that is left, which is why the API refuses a proof without one.
  const noReceipt = { ...proof, txRef: '', receiptData: '' }
  assert.notEqual(paymentSubmissionKey(noReceipt), paymentSubmissionKey({ ...noReceipt, submissionId: 'other' }))
  // A reference, when a record has one, still outranks the image.
  assert.equal(paymentSubmissionKey(proof), paymentSubmissionKey({ ...proof, receiptData: 'data:image/jpeg;base64,YQ==' }))
})

test('a second attempt with the same image resolves to the first pending request', async () => {
  const store = new Map()
  const pathOf = url => String(url).split('/documents/')[1]
  const fetcher = async (url, init = {}) => {
    const clean = String(url).split('?')[0]
    if ((init.method || 'GET') === 'POST' && clean.endsWith(':commit')) {
      const writes = JSON.parse(init.body).writes
      for (const write of writes) {
        const path = pathOf(write.update.name)
        if (write.currentDocument?.exists === false && store.has(path)) return Response.json({ error: { status: 'ALREADY_EXISTS' } }, { status: 409 })
      }
      for (const write of writes) {
        const path = pathOf(write.update.name)
        store.set(path, { ...(store.get(path) || {}), ...fromFsDoc({ fields: write.update.fields }) })
      }
      return Response.json({})
    }
    const path = pathOf(clean)
    if (!store.has(path)) return new Response(null, { status: 404 })
    return Response.json({ fields: toFsDoc(store.get(path)), updateTime: 'v' })
  }
  const args = { base: 'https://firestore.test/documents', headers: {}, projectId: 'example', fetcher }
  const receipt = 'data:image/jpeg;base64,YQ=='
  const first = await savePaymentSubmission({ ...args, proof: { ...proof, txRef: '', receiptData: receipt, submissionId: 'attempt-1' } })
  assert.equal(first.status, 200, JSON.stringify(first))
  const again = await savePaymentSubmission({ ...args, proof: { ...proof, txRef: '', receiptData: receipt, submissionId: 'attempt-9f2' } })
  assert.equal(again.requestId, first.requestId, 'the image decides, not the id the client picked')
  assert.equal(again.duplicate, true)
  assert.equal([...store.keys()].filter(key => key.startsWith('paymentRequests/')).length, 1)
  assert.equal(store.get('paymentRequests/' + first.requestId).receiptDigest.length, 64, 'the digest is on the record')
})
