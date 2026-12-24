// A renewal grace is granted against a transfer reference, and the same transfer must not grant a second one. The guard
// is the document the commit is supposed to create: confirmedPaymentReferences/{sha256(method, reference)}, which the
// handler reads before it does anything ("التحويل ده اتسوّى قبل كده").
//
// On 24 December 2026 that write was `{verify: <path>, currentDocument: {exists: false}}`. `verify` is a real member of
// the commit's operation oneof - a live unauthenticated probe against Firestore answered 409 ALREADY_EXISTS for a verify
// on an existing document and 400 "oneof field 'operation' is already set. Cannot set 'update'" when it was combined
// with an update - but it CHECKS and does not write. So the reference document was never created, the guard never found
// anything, and the same transfer granted grace again and again while returning 200 each time.
//
// This test proves the document exists after a grant and that a replay is refused. It fails on the code above.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { grantRenewalGrace } from '../../server/_renewalGrace.js'
import { cleanPaymentReference } from '../../src/utils/receiptImage.js'

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':')
const project = process.env.GCLOUD_PROJECT || 'demo-rafeeq'
const root = `projects/${project}/databases/(default)/documents`
const base = `http://${host}:${port}/v1/${root}`
const requestId = 'req-grace-1'
const uid = 'member-1'
const reference = 'TRX-4242'
// The handler hashes the cleaned reference, not the raw one (cleanPaymentReference strips the dash: TRX-4242 -> TRX4242).
const key = createHash('sha256').update(JSON.stringify(['InstaPay (EGP)', cleanPaymentReference(reference)])).digest('hex')

// The emulator treats `Authorization: Bearer owner` as an admin call and skips firestore.rules, which is how the
// handler's own fetches reach Firestore in production too (it forwards the caller's Authorization header).
const owner = { authorization: 'Bearer owner' }

const setDoc = async (path, fields) => {
  const body = { fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }])) }
  const r = await fetch(`${base}/${path}`, { method: 'PATCH', headers: { ...owner, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  assert.ok(r.ok, `seeding ${path} answered ${r.status}: ${await r.text()}`)
}
const readDoc = async path => {
  const r = await fetch(`${base}/${path}`, { headers: owner })
  return r.status === 404 ? null : r.json()
}

test('a granted renewal grace leaves the transfer reference behind, and the same transfer cannot grant a second', async () => {
  const now = Date.parse('2026-12-24T09:00:00Z')
  const expiresAt = new Date(now + 24 * 3600 * 1000).toISOString()
  // 24 Dec 2026: the grace path now checks that the currency belongs to the method, the same condition the payment
// screen applies, so a seeded payment carries the currency a real record carries (InstaPay is EGP).
 await setDoc(`paymentRequests/${requestId}`, { uid, txRef: reference, method: 'InstaPay (EGP)', currency: 'EGP', amount: 250, status: 'pending', isTest: false, delivered: false })
  await setDoc(`subscriptions/${uid}`, { tier: 'pro', status: 'active', expiresAt })
  await setDoc('settings/entitlements', { renewalGraceHours: 48 })

  const call = () => grantRenewalGrace({
    base, root, headers: owner, staff: { role: 'owner', email: 'owner@example.test' },
    body: { requestId, verifiedReference: reference, confirmedTransfer: true }, now,
  })

  const first = await call()
  assert.equal(first.status, 200, JSON.stringify(first))

  const left = await readDoc(`confirmedPaymentReferences/${key}`)
  assert.ok(left, 'the transfer reference was not written, so nothing stops the same transfer being used again')

  const replay = await call()
  assert.equal(replay.status, 409, `a replay of the same transfer was answered ${replay.status}, so it granted a second grace`)
})
