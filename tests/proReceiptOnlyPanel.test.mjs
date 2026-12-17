import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the Pro payment form asks for the receipt, not a transaction number', () => {
  const src = read('src/components/SubscriptionCard.jsx')
  assert.doesNotMatch(src, /رقم عملية التحويل/, 'no transaction-number field on the form')
  assert.doesNotMatch(src, /cleanPaymentReference\(txRef\)/, 'the submit gate does not depend on a typed reference')
})

test('the API accepts a submission with no reference and still requires a receipt', () => {
  const api = read('api/promo.js')
  assert.doesNotMatch(api, /اكتب رقم عملية صحيح من الإيصال/, 'an empty reference is not a 400 on submit')
  assert.match(api, /if \(!cleanReceipt\) return res\.status\(400\)/, 'a missing receipt is still refused server-side')
})

test('the activation card shows the receipt beside the amount and the method', () => {
  const src = read('src/AdminPromos.jsx')
  assert.match(src, /const requestHasReceipt = rq =>/, 'one predicate decides whether a request has proof')
  assert.match(src, /إيصال التحويل/, 'the receipt has its own titled block')
  assert.match(src, /max-h-72 w-full rounded-lg border object-contain/, 'the image is shown large enough to read, not as a thumbnail')
  assert.match(src, /\{at\('المبلغ:'\)\}/, 'the amount sits beside it')
  assert.match(src, /\{at\('طريقة الدفع:'\)\}/, 'so does the payment method')
  assert.doesNotMatch(src, /rq\.txRef/, 'no transaction number is printed on the card')
})

test('a request without a receipt cannot be activated', () => {
  const src = read('src/AdminPromos.jsx')
  const activate = src.split('\n').filter(line => line.includes('تفعيل Pro مباشرة'))
  assert.equal(activate.length, 1, 'one activate button')
  assert.match(activate[0], /!requestHasReceipt\(rq\)/, 'and it is disabled when there is no receipt')
  assert.match(src, /مفيش إيصال مرفق على الطلب ده — مينفعش يتفعّل من غيره/, 'the card says why it is disabled')
  assert.match(src, /setDecision\(\{ item: rq, value: 'reject' \}\)/, 'reject stays available')
})
