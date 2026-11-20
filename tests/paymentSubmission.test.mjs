import assert from 'node:assert/strict'
import test from 'node:test'
import { paymentSubmissionKey, savePaymentSubmission } from '../server/_paymentSubmission.js'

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
