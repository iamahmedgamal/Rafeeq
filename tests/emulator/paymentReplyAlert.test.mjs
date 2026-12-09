// A member answers a completion request, and the owner has to hear about it.
//
// The two ways this used to go silent, both against the real handlers and real Firestore:
// 1. the reply path never announced anything, so the request sat in processing until someone opened the
//    dashboard on their own;
// 2. the owner message was keyed on the request alone with `exists: false`, so a second round collided with
//    the first message and the whole commit failed - the alert reached nobody, not just the duplicate.
//
// This walks the path a paying member actually walks: proof, then a request for more, then the answer.

import assert from 'node:assert/strict'
import test from 'node:test'
import { generateKeyPairSync } from 'node:crypto'

const emulator = process.env.FIRESTORE_EMULATOR_HOST
if (!/^127\.0\.0\.1:\d{2,5}$/.test(emulator || '')) throw new Error('Use the loopback Firestore emulator for workflow tests.')
const project = 'rafeeq-payment-reply-test'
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
const userMap = new Map([[owner, 'owner_id'], ['one@example.test', 'user_1']])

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
  throw new Error('Unexpected external request in the payment reply test')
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

const RECEIPT = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='
const OWNER_UIDS = { 'iamahmedgamal.ag@gmail.com': 'owner_a', 'rafeeqapp.eg@gmail.com': 'owner_b', 'ahmedgamalhq@gmail.com': 'owner_c' }

test('a second proof in a completion round reaches the owners, and a second round still does', async t => {
  installBoundary(t)
  await write('settings/pricing', { showPlans: true, monthlyEgp: 39, instapayEnabled: true, paypalEnabled: false })
  await write('admins/reviewer@example.test', { role: 'admin', perms: { payments: true } })
  // The owner addresses have to resolve to accounts, which is how the alert finds who to tell.
  for (const [email, uid] of Object.entries(OWNER_UIDS)) await write('users/' + uid, { uid, email })

  const submitted = await call('one@example.test', {
    action: 'submit_payment_proof', days: 30, method: 'InstaPay (EGP)', amount: 39,
    payerAccount: 'payer@instapay', receiptData: RECEIPT, submissionId: 'attempt-1'
  })
  assert.equal(submitted.code, 200, JSON.stringify(submitted))
  const requestId = submitted.data.requestId

  // The first proof announced itself to all three owners.
  const firstMessages = await Promise.all(Object.values(OWNER_UIDS).map(uid => get(`messages/payment_proof_${requestId}_first_${uid}`)))
  assert.equal(firstMessages.filter(Boolean).length, 3, 'the first proof told every owner')

  // Round one: the owner asks for a clearer receipt, the member answers with a second one.
  const asked = await call(owner, { action: 'admin_update_payment', requestId, status: 'needs_info', reason: 'الإيصال مش واضح' })
  assert.equal(asked.code, 200, JSON.stringify(asked))
  const asked1 = await get('paymentRequests/' + requestId)
  assert.equal(asked1.status, 'needs_info')
  const round1 = asked1.infoRequestId
  assert.ok(round1, 'the request carries the open round')

  const replied = await call('one@example.test', { action: 'reply_payment_request', requestId, round: round1, text: 'بعت صورة أوضح', attachment: RECEIPT })
  assert.equal(replied.code, 200, JSON.stringify(replied))

  const afterReply = await get('paymentRequests/' + requestId)
  assert.equal(afterReply.status, 'processing', 'the request is back in review')
  const roundMessages = await Promise.all(Object.values(OWNER_UIDS).map(uid => get(`messages/payment_proof_${requestId}_${round1}_${uid}`)))
  assert.equal(roundMessages.filter(Boolean).length, 3, 'the answer reached every owner, not just the dashboard')
  assert.ok(Number(afterReply.alertedCount) >= 3, 'and the request records that they were told: ' + afterReply.alertedCount)

  // Round two on the same request: the first round's message must not block the second.
  const askedAgain = await call(owner, { action: 'admin_update_payment', requestId, status: 'needs_info', reason: 'لسه محتاج رقم العملية' })
  assert.equal(askedAgain.code, 200, JSON.stringify(askedAgain))
  const round2 = (await get('paymentRequests/' + requestId)).infoRequestId
  assert.notEqual(round2, round1, 'a new round has its own id')

  const repliedAgain = await call('one@example.test', { action: 'reply_payment_request', requestId, round: round2, text: 'الرقم في الإيصال الجديد', attachment: RECEIPT })
  assert.equal(repliedAgain.code, 200, JSON.stringify(repliedAgain))

  const secondRound = await Promise.all(Object.values(OWNER_UIDS).map(uid => get(`messages/payment_proof_${requestId}_${round2}_${uid}`)))
  assert.equal(secondRound.filter(Boolean).length, 3, 'the second round reached every owner too')
  const firstRoundStill = await get(`messages/payment_proof_${requestId}_${round1}_${OWNER_UIDS['rafeeqapp.eg@gmail.com']}`)
  assert.ok(firstRoundStill, 'and the first round message is still there')
})
