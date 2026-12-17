import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { paymentAmount, usageText } from '../src/admin/paymentRowText.js'

const src = readFileSync(new URL('../src/AdminPromos.jsx', import.meta.url), 'utf8')

test('an amount is shown with the currency it was paid in', () => {
  assert.equal(paymentAmount({ amount: 34.99, currency: 'EGP' }), '34.99 EGP')
  assert.equal(paymentAmount({ amount: 9.9, currency: 'USD' }), '9.9 USD')
  // a missing amount is named, never printed as empty brackets or a zero
  assert.equal(paymentAmount({}), 'المبلغ مش مسجّل')
  assert.equal(paymentAmount({ amount: 0, currency: 'EGP' }), 'المبلغ مش مسجّل')
  assert.equal(paymentAmount({ amount: 'abc' }), 'المبلغ مش مسجّل')
})

test('a missing usage counter is not a zero', () => {
  assert.equal(usageText({ usedCount: 0, maxUses: 5 }), '0 من 5')
  assert.equal(usageText({ usedCount: 2, maxUses: 1 }), '2 من 1')
  assert.equal(usageText({}), 'مش مسجّل')
  assert.equal(usageText({ usedCount: 3 }), '3 مرة')
  assert.equal(usageText({ maxUses: 4 }), 'مش مسجّل من 4')
})

test('the payment row speaks Arabic and never leaves a dash where a state belongs', () => {
  assert.ok(!src.includes('UID:'), 'no UID: label')
  assert.ok(!/\(\{rq\.days\}d\)/.test(src), 'no latin d suffix on days')
  assert.match(src, /معرّف الحساب:/)
  assert.match(src, /\(\{rq\.days\?\?at\('مش مسجّل'\)\} \{at\('يوم'\)\}\)/)
  // the two inventory headings name loading and failure instead of printing a dash
  assert.ok(!/filteredCodes\.length:'—'/.test(src))
  assert.ok(!/redemptions\.length:'—'/.test(src))
  assert.match(src, /ما اتقرأتش/)
  assert.match(src, /بتتحمّل…/)
  // the extend form no longer carries the field id in its label
  assert.ok(!src.includes('معرّف المستخدم (UID)'))
  assert.ok(!src.includes('placeholder="User UID"'))
})
