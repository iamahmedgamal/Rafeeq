import assert from 'node:assert/strict'
import test from 'node:test'
import { toFsDoc } from '../server/_firebaseAdmin.js'
import { reviewPayment } from '../server/_paymentReview.js'
import { getProPlans } from '../src/utils/planPricing.js'

const base = 'https://example.test/documents'
const options = { base, projectId: 'example', headers: {}, staff: { email: 'reviewer@example.test' }, requestId: 'PAY-1' }
const document = (fields, updateTime) => Response.json({ fields: toFsDoc(fields), updateTime })

test('payment approval commits renewal, request decision and audit together', async t => {
  let status = 'pending'
  let writes
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === base + '/paymentRequests/PAY-1') return document({ uid: 'user', days: 30, status }, 'request-version')
    if (url === base + '/subscriptions/user') {
      return document({ tier: 'pro', status: 'active', expiresAt: '2099-01-01T00:00:00.000Z' }, 'subscription-version')
    }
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

  const retried = await reviewPayment({ ...options, decision: 'activate' })
  assert.equal(retried.status, 200)
  assert.equal(globalThis.fetch.mock.callCount(), 4)
  assert.equal((await reviewPayment({ ...options, decision: 'send_code' })).status, 409)
})

test('payment approval rejects a test request before writing an entitlement', async t => {
  t.mock.method(globalThis, 'fetch', async () => document({ uid: 'user', days: 30, isTest: true }, 'request-version'))
  assert.equal((await reviewPayment({ ...options, decision: 'activate' })).status, 400)
  assert.equal(globalThis.fetch.mock.callCount(), 1)
})

test('Pro plans use configured positive prices and shared fallbacks', () => {
  assert.deepEqual(getProPlans({ monthlyEgp: 60, monthlyUsd: -2 })[0], {
    id: 'monthly', label: 'شهري', days: 30, egp: 60, usd: 1.5
  })
})
