import assert from 'node:assert/strict'
import test from 'node:test'
import { toFsDoc } from '../server/_firebaseAdmin.js'
import { reviewPayment } from '../server/_paymentReview.js'
import { getProPlans } from '../src/utils/planPricing.js'
import { updatePromoStatus } from '../server/_promoStatus.js'
import { summarizePayments } from '../src/admin/paymentMetrics.js'

const base = 'https://example.test/documents'
const options = { base, projectId: 'example', headers: {}, staff: { email: 'reviewer@example.test', role:'owner' }, requestId: 'PAY-1', confirmedTransfer:true, verifiedReference:'REF-12345' }
const document = (fields, updateTime) => Response.json({ fields: toFsDoc(fields), updateTime })

test('payment approval commits renewal, request decision and audit together', async t => {
  let status = 'pending'
  let writes
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === base + '/paymentRequests/PAY-1') return document({ uid: 'user', days: 30, status, txRef:'REF12345', method:'InstaPay (EGP)', currency:'EGP', amount:39 }, 'request-version')
    if (url === base + '/subscriptions/user') {
      return document({ tier: 'pro', status: 'active', expiresAt: '2099-01-01T00:00:00.000Z' }, 'subscription-version')
    }
    // the reference is checked before the commit, so an approval cannot reuse another account's transfer
    if (url.startsWith(base + '/confirmedPaymentReferences/')) return new Response(null, { status: 404 })
    // the profile is read before the commit too, so a missing profile is created whole instead of as two fields
    if (url.startsWith(base + '/communityProfiles/')) return new Response(null, { status: 404 })
    assert.equal(url, base + ':commit')
    writes = JSON.parse(init.body).writes
    status = 'activated'
    return Response.json({})
  })

  const first = await reviewPayment({ ...options, decision: 'activate' })
  assert.equal(first.result.expiresAt, '2099-01-31T00:00:00.000Z')
  const writeFor = path => writes.find(write => write.update.name.includes(path))
  assert.deepEqual(writeFor('/paymentRequests/').currentDocument, { updateTime: 'request-version' })
  assert.deepEqual(writeFor('/subscriptions/').currentDocument, { updateTime: 'subscription-version' })
  assert.ok(writeFor('/communityProfiles/'))
  assert.ok(writeFor('/proAuditLogs/'))
  assert.ok(writeFor('/messages/'))
  assert.deepEqual(writeFor('/confirmedPaymentReferences/').currentDocument,{ exists:false })

  const retried = await reviewPayment({ ...options, decision: 'activate' })
  assert.equal(retried.status, 200)
  // first approval: request, reference check, subscription, profile read, commit. The retry stops at the request read.
  assert.equal(globalThis.fetch.mock.callCount(), 6)
  assert.equal((await reviewPayment({ ...options, decision: 'send_code' })).status, 409)
})

test('payment approval rejects a test request before writing an entitlement', async t => {
  t.mock.method(globalThis, 'fetch', async () => document({ uid: 'user', days: 30, isTest: true }, 'request-version'))
  assert.equal((await reviewPayment({ ...options, decision: 'activate' })).status, 400)
  assert.equal(globalThis.fetch.mock.callCount(), 1)
})

test('owner approval requires verified transfer details and refuses a reused cross-account reference', async t => {
  let commits = 0
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('/paymentRequests/')) return document({uid:'another-user',days:30,status:'processing',method:'InstaPay (EGP)',currency:'EGP',amount:39,txRef:'ref12345'},'req')
    if (url.includes('/subscriptions/')) return new Response(null,{status:404})
    if (url.includes('/confirmedPaymentReferences/')) return new Response(null,{status:404})
    if (url.includes('/communityProfiles/')) return new Response(null,{status:404})
    if (url === base + ':commit') commits++
    return new Response(null,{status:409})
  })
  assert.equal((await reviewPayment({...options,decision:'activate',staff:{role:'superadmin'}})).status,403)
  assert.equal((await reviewPayment({...options,decision:'activate',confirmedTransfer:false})).status,400)
  assert.equal((await reviewPayment({...options,decision:'activate',verifiedReference:'REF99999'})).status,400)
  assert.equal(commits,0)
  assert.equal((await reviewPayment({...options,decision:'activate'})).status,409)
  assert.equal(commits,1)
})

test('Pro plans use configured positive prices and shared fallbacks', () => {
  assert.deepEqual(getProPlans({ monthlyEgp: 60, monthlyUsd: -2 })[0], {
    id: 'monthly', label: 'شهري', days: 30, egp: 60, usd: 2
  })
})

test('revoking a promo updates the code and audit without changing existing subscriptions', async t => {
  let revoked = false
  let writes
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === base + '/promoCodes/RFQ-TEST') return document({ revoked }, 'promo-version')
    assert.equal(url, base + ':commit')
    writes = JSON.parse(init.body).writes
    revoked = true
    return Response.json({})
  })
  const update = { ...options, code: 'RFQ-TEST', field: 'revoked', value: true }
  assert.equal((await updatePromoStatus(update)).status, 200)
  assert.equal(writes.length, 2)
  assert.match(writes[0].update.name, /\/promoCodes\/RFQ-TEST$/)
  assert.deepEqual(writes[0].currentDocument, { updateTime: 'promo-version' })
  assert.equal(writes[0].update.fields.revoked.booleanValue, true)
  assert.match(writes[1].update.name, /\/auditLog\//)
  assert.equal((await updatePromoStatus(update)).status, 200)
  assert.equal((await updatePromoStatus({ ...update, field: 'usedCount' })).status, 400)
  assert.equal(globalThis.fetch.mock.callCount(), 3)
})

test('payment metrics include the whole review queue and only real confirmed revenue', () => {
  const requests = [
    { status: 'pending' }, { status: 'processing' }, { status: 'approved' },
    { status: 'activated', currency: 'EGP', amount: '49' },
    { status: 'code_sent', currency: 'USD', amount: 1.5 },
    { status: 'activated', currency: 'EGP', amount: 499, isTest: true },
    { status: 'refunded', currency: 'EGP', amount: 129 },
    { status: 'activated', currency: 'USD', amount: 'invalid' }
  ]
  assert.deepEqual(summarizePayments(requests), { pendingCount: 3, EGP: 49, USD: 1.5 })
})


test('reviewed promo flags reject changes since displayed state and revoked pause, with no writes',async t=>{
 let state={paused:true,revoked:false},commits=0
 t.mock.method(globalThis,'fetch',async(url)=>{if(url===base+'/promoCodes/RFQ-TEST')return document(state,'v2');commits++;return Response.json({})})
 const update={...options,code:'RFQ-TEST',field:'revoked',value:true,expectedFlags:{paused:false,revoked:false}}
 assert.equal((await updatePromoStatus(update)).status,409);assert.equal(commits,0)
 state={paused:false,revoked:true}
 assert.equal((await updatePromoStatus({...update,field:'paused',expectedFlags:undefined})).status,409);assert.equal(commits,0)
 assert.equal((await updatePromoStatus({...update,expectedFlags:{paused:'false',revoked:false}})).status,400);assert.equal(commits,0)
})

test('a transfer already approved on another request is refused by name, before any write', async t => {
  let commits = 0
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('/paymentRequests/')) return document({uid:'user',days:30,status:'processing',method:'InstaPay (EGP)',currency:'EGP',amount:39,txRef:'REF-12345'},'req')
    if (url.includes('/confirmedPaymentReferences/')) return document({ requestId: 'PAY-OTHER' }, 'ref')
    commits++
    return new Response(null,{status:409})
  })
  const result = await reviewPayment({ ...options, decision: 'activate' })
  assert.equal(result.status, 409)
  // the admin is told which request used it, instead of being told to refresh
  assert.match(result.error, /PAY-OTHER/)
  assert.match(result.error, /اتعمد قبل كده/)
  assert.equal(commits, 0)
})
