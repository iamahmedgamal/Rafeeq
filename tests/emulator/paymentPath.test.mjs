// The whole payment path, in one case, against the real handlers and real Firestore:
// a member uploads a receipt, the owner approves it from the dashboard with the reference they read off the
// transfer, and the Pro the app reads switches on.
//
// Each step is asserted where it is visible: the request the member can follow, the subscription document the
// app's own Pro screen reads, the profile flag the rest of the app uses, and the reference record that makes a
// second approval of the same transfer impossible.

import assert from 'node:assert/strict'
import test from 'node:test'
import { generateKeyPairSync } from 'node:crypto'

const emulator = process.env.FIRESTORE_EMULATOR_HOST
if (!/^127\.0\.0\.1:\d{2,5}$/.test(emulator || '')) throw new Error('Use the loopback Firestore emulator for workflow tests.')
const project = 'rafeeq-payment-path-test'
const owner = 'rafeeqapp.eg@gmail.com'
const client = globalThis.fetch
const root = `http://${emulator}/v1/projects/${project}/databases/(default)/documents`
const authHeaders = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }
process.env.FIREBASE_PROJECT_ID = project
process.env.FIREBASE_WEB_API_KEY = 'fixture'
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
  project_id: project, client_email: 'fixture@example.test',
  private_key: generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
})
const [{ toFsDoc, fromFsDoc }, { default: promo }] = await Promise.all([
  import('../../server/_firebaseAdmin.js'), import('../../api/promo.js')
])

const token = email => 'fixture.' + Buffer.from(JSON.stringify({
  email, email_verified: true, aud: project, iss: `https://securetoken.google.com/${project}`,
  auth_time: Math.floor(Date.now() / 1000), firebase: { sign_in_provider: 'google.com' }
})).toString('base64url') + '.isolated'
const userMap = new Map([[owner, 'owner_id'], ['reviewer@example.test', 'reviewer_id'], ['one@example.test', 'user_1']])

const installBoundary = t => t.mock.method(globalThis, 'fetch', async (url, opts = {}) => {
  const parsed = new URL(url)
  if (parsed.hostname === 'identitytoolkit.googleapis.com') {
    const claims = JSON.parse(Buffer.from(JSON.parse(opts.body).idToken.split('.')[1], 'base64url'))
    const uid = userMap.get(claims.email)
    return Response.json({ users: uid ? [{ localId: uid, email: claims.email, emailVerified: true, providerUserInfo: [{ providerId: 'google.com' }] }] : [] })
  }
  if (parsed.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'owner' })
  if (parsed.hostname === 'firestore.googleapis.com') {
    assert.ok(parsed.pathname.includes('/projects/' + project + '/'))
    return client(`http://${emulator}${parsed.pathname}${parsed.search}`, { ...opts, headers: authHeaders })
  }
  throw new Error('Unexpected external request in the payment path test')
})

const call = async (email, body) => {
  const result = {}
  await promo({ method: 'POST', headers: { authorization: 'Bearer ' + token(email) }, body }, {
    setHeader() {}, status(code) { result.code = code; return this }, json(value) { result.data = value; return this }
  })
  return result
}
const write = async (path, value) => {
  const response = await client(root + '/' + path, { method: 'PATCH', headers: authHeaders, body: JSON.stringify({ fields: toFsDoc(value) }) })
  assert.ok(response.ok, await response.text())
}
const get = async path => {
  const response = await client(root + '/' + path, { headers: authHeaders })
  if (response.status === 404) return null
  assert.ok(response.ok)
  return fromFsDoc(await response.json())
}

test('a receipt, an owner approval, and the Pro the app reads: one path', async t => {
  installBoundary(t)
  await write('settings/pricing', { showPlans: true, monthlyEgp: 39, instapayEnabled: true, paypalEnabled: false })
  await write('admins/reviewer@example.test', { role: 'admin', perms: { payments: true } })

  // 1. The member sends the receipt the app form collects: an image, the amount, the account it came from.
  const submitted = await call('one@example.test', {
    action: 'submit_payment_proof', days: 30, method: 'InstaPay (EGP)', amount: 39,
    payerAccount: 'payer@instapay', receiptData: 'data:image/jpeg;base64,YQ==', submissionId: 'attempt-1'
  })
  assert.equal(submitted.code, 200, JSON.stringify(submitted))
  const requestId = submitted.data.requestId
  const request = await get('paymentRequests/' + requestId)
  assert.equal(request.status, 'pending', 'the member can follow it in طلباتي')
  assert.equal(request.txRef, '', 'no reference is invented at submission')
  assert.equal(await get('subscriptions/user_1'), null, 'a receipt is not a subscription')

  // 2. The owner approves it with the reference they read off the transfer.
  const approved = await call(owner, { action: 'admin_review_payment', requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'IPN-2026-0099' })
  assert.equal(approved.code, 200, JSON.stringify(approved))

  // 3. What the app reads as Pro.
  const sub = await get('subscriptions/user_1')
  assert.equal(sub.tier, 'pro')
  assert.equal(sub.status, 'active')
  const days = Math.round((Date.parse(sub.expiresAt) - Date.now()) / 86400000)
  assert.ok(days >= 29 && days <= 30, 'thirty days from the approval, got ' + days)
  assert.equal((await get('communityProfiles/user_1')).isPro, true, 'the flag the rest of the app reads')
  assert.equal((await get('paymentRequests/' + requestId)).status, 'activated')
  assert.equal((await get('messages/payment_' + requestId)).targetTab, 'profile', 'the member is told where to look')

  // 4. The same approval pressed twice does not buy a second month.
  const again = await call(owner, { action: 'admin_review_payment', requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'IPN-2026-0099' })
  assert.equal(again.code, 200, 'a repeat on the same request is a no-op, not an error')
  assert.equal((await get('subscriptions/user_1')).expiresAt, sub.expiresAt, 'and the term did not move')

  // 5. A second receipt from the same member, for the same transfer, cannot ride the same reference.
  const second = await call('one@example.test', {
    action: 'submit_payment_proof', days: 30, method: 'InstaPay (EGP)', amount: 39,
    payerAccount: 'payer@instapay', receiptData: 'data:image/jpeg;base64,Yg==', submissionId: 'attempt-2'
  })
  assert.equal(second.code, 200, JSON.stringify(second))
  const staffTry = await call('reviewer@example.test', { action: 'admin_review_payment', requestId: second.data.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'IPN-2026-0100' })
  assert.equal(staffTry.code, 403, 'only the owner activates: ' + JSON.stringify(staffTry))
  const reused = await call(owner, { action: 'admin_review_payment', requestId: second.data.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'IPN-2026-0099' })
  assert.equal(reused.code, 409, 'the spent reference is refused: ' + JSON.stringify(reused))
  assert.equal((await get('paymentRequests/' + second.data.requestId)).status, 'pending')

  // 6. A real second payment extends the term instead of replacing it.
  const extended = await call(owner, { action: 'admin_review_payment', requestId: second.data.requestId, decision: 'activate', confirmedTransfer: true, verifiedReference: 'IPN-2026-0100' })
  assert.equal(extended.code, 200, JSON.stringify(extended))
  const later = await get('subscriptions/user_1')
  const added = Math.round((Date.parse(later.expiresAt) - Date.parse(sub.expiresAt)) / 86400000)
  assert.ok(added >= 29 && added <= 30, 'thirty more days, got ' + added)
})
