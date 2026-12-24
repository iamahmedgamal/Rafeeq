// Two money-path regressions found in review (24 Dec 2026).
// 1. A request that was granted a renewal grace already owns confirmedPaymentReferences/{key}; the approval wrote it a
//    second time with exists:false, so the commit failed with ALREADY_EXISTS and the request could never be approved.
// 2. The owner alert took `.uid` from fromFsDoc(userDocument), but the account id is the document id, so no owner was told.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { toFsDoc } from '../server/_firebaseAdmin.js'
import { reviewPayment } from '../server/_paymentReview.js'
import { notifyOwnersOfProof, PAYMENT_OWNER_EMAILS } from '../server/_paymentAlerts.js'

const base = 'https://example.test/documents'
const options = { base, projectId: 'example', headers: {}, staff: { email: 'reviewer@example.test', role: 'owner' }, requestId: 'PAY-1', confirmedTransfer: true, verifiedReference: 'REF-12345' }
const document = (fields, updateTime) => Response.json({ fields: toFsDoc(fields), updateTime })

test('approving a request that was granted a renewal grace updates its own reference instead of re-creating it', async t => {
  const key = createHash('sha256').update(JSON.stringify(['InstaPay (EGP)', 'REF12345'])).digest('hex')
  let writes
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === base + '/paymentRequests/PAY-1') return document({ uid: 'user', days: 30, status: 'pending', txRef: 'REF12345', method: 'InstaPay (EGP)', currency: 'EGP', amount: 39, renewalGraceUntil: '2099-01-01T00:00:00.000Z' }, 'request-version')
    if (url === base + '/subscriptions/user') return document({ tier: 'pro', status: 'active', expiresAt: '2099-01-01T00:00:00.000Z' }, 'subscription-version')
    // the grace already wrote this reference for the same request
    if (url === base + '/confirmedPaymentReferences/' + key) return document({ requestId: 'PAY-1', at: '2026-12-24T00:00:00.000Z' }, 'reference-version')
    if (url.startsWith(base + '/communityProfiles/')) return new Response(null, { status: 404 })
    assert.equal(url, base + ':commit')
    writes = JSON.parse(init.body).writes
    return Response.json({})
  })
  const result = await reviewPayment({ ...options, decision: 'activate' })
  assert.equal(result.status, 200)
  const reference = writes.filter(write => write.update.name.includes('/confirmedPaymentReferences/'))
  assert.equal(reference.length, 1)
  assert.deepEqual(reference[0].currentDocument, { updateTime: 'reference-version' })
})

test('owners are alerted when the user document carries no uid field', async () => {
  const commits = []
  const fetcher = async (url, init = {}) => {
    if (String(url).endsWith(':runQuery')) {
      return { ok: true, status: 200, json: async () => [{ document: { name: 'projects/p/databases/(default)/documents/users/owner_uid', fields: { email: { stringValue: 'x@example.test' } } } }] }
    }
    if (String(url).endsWith(':commit')) { commits.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({}) } }
    throw new Error('unexpected ' + url)
  }
  const result = await notifyOwnersOfProof({ base: 'https://firestore.test/v1/projects/p/databases/(default)/documents', projectId: 'p', headers: {}, requestId: 'REQ-1', email: 'a@b.test', planLabel: 'Pro', amount: 39, currency: 'EGP', fetcher })
  assert.ok(PAYMENT_OWNER_EMAILS.length > 0)
  assert.equal(result.notified, 1)
  assert.ok(commits[0].writes[0].update.name.endsWith('_owner_uid'))
})

test('Firestore write names start with projects/, never with the https base', async () => {
  const { takeNotifyBudget } = await import('../api/notify.js')
  const seen = []
  const fetcher = async (url, init = {}) => {
    if (String(url).endsWith(':commit')) { seen.push(JSON.parse(init.body).writes[0].update.name); return { ok: true, status: 200, json: async () => ({}) } }
    return { ok: false, status: 404, json: async () => ({}) }
  }
  await takeNotifyBudget({ base: 'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents', token: 't', actorId: 'a', all: false, fetcher })
  assert.equal(seen[0].startsWith('projects/p/databases/(default)/documents/rateLimits/'), true)
})
