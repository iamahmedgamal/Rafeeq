// Money path review, 23 Dec 2026, items 1 and 4.
//
// 1. A receipt over ~768 KB could never be stored: the screen allowed 1 MB, the API allowed 1,000,000 bytes, and the
//    document it lands in is capped at 1,048,576 while base64 carries four characters for every three bytes. The store
//    refused it and the refusal reached the person as a 503 "try again", so they retried a step that could never work.
// 2. A member holding only the settings permission could flip isTest on a real payment, which decides whether that
//    payment can ever be activated.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import {
  FIRESTORE_DOC_LIMIT_BYTES, MAX_RECEIPT_BYTES, MAX_RECEIPT_DATA_URL_CHARS,
  MAX_RECEIPT_PDF_BYTES, isReceiptImage, isReceiptPdf,
} from '../src/utils/receiptImage.js'
import { savePaymentSubmission } from '../server/_paymentSubmission.js'

const dataUrlOf = bytes => 'data:image/jpeg;base64,' + 'A'.repeat(Math.ceil(bytes / 3) * 4)

test('the receipt ceiling is the one the store allows, not a round number', () => {
  assert.equal(FIRESTORE_DOC_LIMIT_BYTES, 1048576)
  // Four characters per three bytes, plus the envelope the document needs.
  // A real data URL, prefix included: 'data:image/jpeg;base64,' is 23 characters and it is stored with the value, so a
  // budget without it lets a file through that the shape check then refuses as unreadable.
  const atCeiling = dataUrlOf(MAX_RECEIPT_BYTES)
  assert.ok(atCeiling.length <= MAX_RECEIPT_DATA_URL_CHARS, `a receipt at the byte ceiling is ${atCeiling.length} characters, over the ${MAX_RECEIPT_DATA_URL_CHARS} budget`)
  assert.equal(isReceiptImage(atCeiling), true, 'a receipt at the byte ceiling must be accepted')
  const oneOver = dataUrlOf(MAX_RECEIPT_BYTES + 9)
  assert.ok(oneOver.length > MAX_RECEIPT_DATA_URL_CHARS, 'the ceiling does not actually bind')
  assert.ok(MAX_RECEIPT_DATA_URL_CHARS + 4096 <= FIRESTORE_DOC_LIMIT_BYTES, 'the data URL plus the document envelope overflows the document')
  assert.equal(MAX_RECEIPT_PDF_BYTES, MAX_RECEIPT_BYTES, 'the PDF path uses a different ceiling from the image path')
})

test('760 KB of receipt is accepted and 790 KB is refused before it is sent', () => {
  const ok = dataUrlOf(760 * 1024)
  const tooBig = dataUrlOf(790 * 1024)
  assert.equal(isReceiptImage(ok), true, '760 KB must be accepted: it fits the document')
  assert.equal(isReceiptImage(tooBig), false, '790 KB must be refused: it cannot be stored')
  assert.ok(tooBig.length > MAX_RECEIPT_DATA_URL_CHARS)
  // The PDF path answers the same way, with the same ceiling.
  assert.equal(isReceiptPdf(dataUrlOf(760 * 1024).replace('data:image/jpeg', 'data:application/pdf').replace('AAAA', 'JVBERi0xLjQK')), false,
    'a PDF payload that is not a PDF is refused for being unreadable, not for its size')
})

test('a receipt the store refuses for its size is a 413, not a 503 to retry forever', async () => {
  const oversize = {
    ok: false, status: 400,
    json: async () => ({ error: { status: 'INVALID_ARGUMENT', message: 'Document exceeds maximum allowed size (1048576 bytes)' } }),
  }
  const notFound = { ok: false, status: 404, json: async () => ({}) }
  const calls = []
  const fetcher = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET' })
    if (String(url).includes(':commit')) return oversize
    return notFound
  }
  const result = await savePaymentSubmission({
    base: 'https://example.test/v1', headers: {}, projectId: 'demo',
    proof: {
      uid: 'uid-1', email: 'a@b.test', plan: 'pro', planLabel: 'Pro', amount: 100, currency: 'EGP', days: 30,
      payerAccount: 'ACCT-1', txRef: 'REF12345',
      createdAt: '2026-12-23T00:00:00.000Z', receiptData: dataUrlOf(900 * 1024),
    },
    fetcher,
  })
  assert.equal(result.status, 413, `an oversized receipt must not come back as ${result.status}`)
  assert.match(result.error, /أكبر من الحجم/)
})

test('only the owner may move a payment between test and real', () => {
  const promo = fs.readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
  const block = promo.slice(promo.indexOf('if (isTest !== undefined)'), promo.indexOf('if (isTest !== undefined)') + 900)
  assert.match(block, /staff\.role !== 'owner'/, 'a member can still flip isTest on a payment')
  assert.match(block, /res\.status\(403\)/, 'the refusal is not a 403')
  assert.ok(block.indexOf("staff.role !== 'owner'") < block.indexOf('patch.isTest'), 'the role check runs after the flag is set')
})
