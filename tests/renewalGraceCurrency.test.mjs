// A payment record whose method and currency disagree is not a payment the owner reviewed. The payment screen
// already refuses it (server/_paymentReview.js), and the renewal-grace path did not: it asked only for an amount
// above zero, so a record that is refused there could still buy a grace period here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { grantRenewalGrace } from '../server/_renewalGrace.js'

const doc = (fields, updateTime = '2026-12-24T00:00:00.000000Z') => ({ name: 'projects/p/databases/(default)/documents/x/1', updateTime, fields })
const str = value => ({ stringValue: String(value) })
const num = value => ({ integerValue: String(value) })
const bool = value => ({ booleanValue: value })

function fakeFetch(payment) {
  return async url => {
    if (String(url).endsWith('/paymentRequests/req000000000000000001')) return { ok: true, status: 200, json: async () => payment }
    return { ok: false, status: 404, json: async () => ({}) }
  }
}

const payment = (method, currency) => doc({
  uid: str('uid12345678'), isTest: bool(false), delivered: bool(false), status: str('pending'),
  txRef: str('TRX-2026-0001'), method: str(method), currency: str(currency), amount: num(600)
})

const body = { requestId: 'req000000000000000001', verifiedReference: 'TRX-2026-0001', confirmedTransfer: true }
const staff = { role: 'owner', email: 'owner@example.com' }

async function run(paymentDoc) {
  const original = globalThis.fetch
  globalThis.fetch = fakeFetch(paymentDoc)
  try {
    return await grantRenewalGrace({ base: 'https://firestore.example/v1/projects/p/databases/(default)/documents', root: 'projects/p/databases/(default)/documents', headers: {}, staff, body })
  } finally { globalThis.fetch = original }
}

test('a payment whose currency does not belong to its method buys no grace', async () => {
  for (const [method, currency] of [['PayPal (USD)', 'EGP'], ['InstaPay (EGP)', 'USD'], ['PayPal (USD)', ''], ['InstaPay (EGP)', 'SAR']]) {
    const result = await run(payment(method, currency))
    assert.equal(result.status, 409, `${method} with currency ${currency || '(none)'} must be refused`)
    assert.match(result.error, /مش مؤهل/, `${method} with ${currency || '(none)'} is refused as ineligible, not as a race`)
  }
})

test('a payment whose currency matches its method passes the eligibility gate', async () => {
  for (const [method, currency] of [['PayPal (USD)', 'USD'], ['InstaPay (EGP)', 'EGP']]) {
    const result = await run(payment(method, currency))
    // The subscription read comes after the gate and returns 404 in this fixture, so reaching that refusal is
    // the proof the currency was not the thing that stopped it.
    assert.doesNotMatch(String(result.error || ''), /مش مؤهل/, `${method} with ${currency} must not be refused on eligibility`)
  }
})
