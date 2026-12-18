import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { generateKeyPairSync } from 'node:crypto'
import promoHandler, { cleanPricingPatch, pricingMovedSinceRead } from '../api/promo.js'
import communityHandler from '../api/community.js'
import { memberPointsLedgerWrite } from '../server/_pointsLedger.js'

// The four permission defects the independent audit found on this head, proved against the real handlers:
// a settings staffer cannot grant themselves Pro, a receipt for 1 EGP fails against the price of record, a
// settings staffer cannot revoke a paying customer, and the points ledger moves in the same commit as the
// balance it explains.

const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
const SERVICE_ACCOUNT = JSON.stringify({ project_id: 'fictional', client_email: 'local@test.invalid', private_key: privateKey })
const ROOT = 'projects/fictional/databases/(default)/documents'

const str = v => ({ stringValue: String(v) })
const bool = v => ({ booleanValue: !!v })
const num = v => (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
const document = (path, fields) => ({ name: `${ROOT}/${path}`, fields })

const AMOUNTS = { monthlyEgp: 34.99, quarterlyEgp: 129, yearlyEgp: 299.99, monthlyUsd: 1.5, quarterlyUsd: 3.5, yearlyUsd: 9.9 }
// The document as the dashboard read it: the review's baseline, which the save is checked against.
const EXPECTED = { ...AMOUNTS, showPlans: true, instapayEnabled: true, paypalEnabled: true }

const STAFF = { localId: 'staff-uid-1', email: 'staff@example.test', emailVerified: true }
const OWNER = { localId: 'owner-uid-1', email: 'iamahmedgamal.ag@gmail.com', emailVerified: true }

function response() {
  return {
    code: 200,
    body: undefined,
    status(code) { this.code = code; return this },
    json(value) { this.body = value; return this },
    setHeader() { return this },
    end() { return this }
  }
}

// Every outbound request the handler makes goes through here, so a test can prove that a refused action
// never reached Firestore at all.
function stubFetch(route) {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    const call = { url: String(url), method: init.method || 'GET', body: init.body }
    calls.push(call)
    return route(call)
  }
  return {
    calls,
    commits: () => calls.filter(c => c.url.endsWith(':commit')),
    restore: () => { globalThis.fetch = original }
  }
}

const oauth = call => (call.url.startsWith('https://oauth2.googleapis.com/token') ? Response.json({ access_token: 'synthetic' }) : null)
const staffDoc = (role, perms) => Response.json({ fields: { role: str(role), perms: { mapValue: { fields: Object.fromEntries(Object.entries(perms).map(([k, v]) => [k, bool(v)])) } } } })

async function withServiceAccount(run) {
  const previous = process.env.FIREBASE_SERVICE_ACCOUNT
  const previousKey = process.env.FIREBASE_WEB_API_KEY
  process.env.FIREBASE_SERVICE_ACCOUNT = SERVICE_ACCOUNT
  process.env.FIREBASE_WEB_API_KEY = 'synthetic-web-api-key'
  try {
    return await run()
  } finally {
    if (previous === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT
    else process.env.FIREBASE_SERVICE_ACCOUNT = previous
    if (previousKey === undefined) delete process.env.FIREBASE_WEB_API_KEY
    else process.env.FIREBASE_WEB_API_KEY = previousKey
  }
}

// A signed-in member with a fresh account: the reads every action makes before it reaches its own branch.
const memberRoutes = (user, extra = {}) => call => {
  const token = oauth(call)
  if (token) return token
  if (call.url.includes('accounts:lookup')) return Response.json({ users: [user] })
  if (call.url.includes('/settings/app')) return new Response('', { status: 404 })
  if (call.url.includes('/settings/liveControl')) return new Response('', { status: 404 })
  if (call.url.includes('/subscriptions/')) return new Response('', { status: 404 })
  if (call.url.includes('/communityProfiles/')) return new Response('', { status: 404 })
  if (call.url.includes('/admins/')) return staffDoc('admin', { settings: true })
  const custom = extra[call.url.split('/').pop()] || extra[call.url]
  if (custom) return custom
  throw new Error('unexpected request: ' + call.url)
}

test('defect 1: a staff token cannot grant Pro, and nobody can grant it to their own account', async () => {
  await withServiceAccount(async () => {
    // A staffer holding the settings permission, passing their own uid and a year.
    const staff = stubFetch(memberRoutes(STAFF))
    try {
      const res = response()
      await communityHandler({ method: 'POST', headers: { authorization: 'Bearer staff' }, body: { action: 'admin_grant_pro', targetUid: 'staff-uid-1', days: 365 } }, res)
      assert.equal(res.code, 403, 'the settings permission no longer reaches the grant')
      assert.equal(staff.commits().length, 0, 'no subscription may be written')
    } finally { staff.restore() }

    // The owner still cannot write Pro onto the account they are signed in with.
    const owner = stubFetch(memberRoutes(OWNER))
    try {
      const res = response()
      await communityHandler({ method: 'POST', headers: { authorization: 'Bearer owner' }, body: { action: 'admin_grant_pro', targetUid: 'owner-uid-1', days: 365 } }, res)
      assert.equal(res.code, 403)
      assert.match(String(res.body?.error), /نفسك/)
      assert.equal(owner.commits().length, 0)
    } finally { owner.restore() }

    // The owner granting another account is unchanged.
    const grant = stubFetch(call => {
      if (call.url.endsWith(`/communityProfiles/member-uid-2`)) return Response.json(document('communityProfiles/member-uid-2', { uid: str('member-uid-2'), points: num(0) }))
      if (call.url.endsWith(':commit')) return Response.json({})
      return memberRoutes(OWNER)(call)
    })
    try {
      const res = response()
      await communityHandler({ method: 'POST', headers: { authorization: 'Bearer owner' }, body: { action: 'admin_grant_pro', targetUid: 'member-uid-2', days: 30 } }, res)
      assert.equal(res.code, 200)
      const writes = JSON.parse(grant.commits()[0].body).writes
      const paths = writes.map(w => w.update.name)
      assert.ok(paths.some(p => p.endsWith('/subscriptions/member-uid-2')))
      assert.ok(paths.some(p => p.includes('/proAuditLogs/')))
    } finally { grant.restore() }
  })
})

test('defect 2: a 1 EGP receipt fails against the price of record, and the price is written for the owner only', async () => {
  const pricing = { showPlans: bool(true), instapayEnabled: bool(true), paypalEnabled: bool(true), yearlyEgp: num(299.99), monthlyEgp: num(34.99), quarterlyEgp: num(129), monthlyUsd: num(1.5), quarterlyUsd: num(3.5), yearlyUsd: num(9.9) }
  const paymentRoutes = extra => call => {
    const token = oauth(call)
    if (token) return token
    if (call.url.includes('accounts:lookup')) return Response.json({ users: [{ localId: 'member-uid-3', email: 'member@example.test', emailVerified: true }] })
    if (call.url.endsWith('/settings/pricing')) return Response.json(document('settings/pricing', pricing))
    if (call.url.includes('/communityProfiles/')) return new Response('', { status: 404 })
    if (call.url.includes('/rateLimits/')) return new Response('', { status: 404 })
    if (call.url.endsWith(':commit')) return Response.json({})
    if (call.url.endsWith(':runQuery')) return Response.json([])
    if (call.method === 'PATCH') return Response.json({})
    return extra(call)
  }
  await withServiceAccount(async () => {
    // 1 EGP for the yearly plan: the amount check reads the price of record, not the receipt.
    const cheap = stubFetch(paymentRoutes(() => { throw new Error('a refused amount must not reach a write') }))
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer member' }, body: { action: 'submit_payment_proof', days: 365, method: 'InstaPay (EGP)', amount: 1, payerAccount: 'payer@example.test', receiptData: 'data:image/png;base64,iVBORw0KGgo=' } }, res)
      assert.equal(res.code, 409)
      assert.equal(cheap.commits().length, 0)
    } finally { cheap.restore() }

    // The real price passes the same check and reaches the submission commit.
    const exact = stubFetch(paymentRoutes(() => Response.json({})))
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer member' }, body: { action: 'submit_payment_proof', days: 365, method: 'InstaPay (EGP)', amount: 299.99, payerAccount: 'payer@example.test', receiptData: 'data:image/png;base64,iVBORw0KGgo=' } }, res)
      assert.equal(res.code, 200)
      assert.equal(exact.commits().length, 1)
    } finally { exact.restore() }

    // Only the owner may move that number, and only through the server.
    const staffPricing = stubFetch(memberRoutes(STAFF))
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer staff' }, body: { action: 'admin_update_pricing', patch: { ...AMOUNTS, yearlyEgp: 1 }, expected: { ...EXPECTED } } }, res)
      assert.equal(res.code, 403)
      assert.equal(staffPricing.commits().length, 0)
    } finally { staffPricing.restore() }

    // The owner's write lands as one commit: the price and the audit row that names it.
    const ownerPricing = stubFetch(call => {
      if (call.url.endsWith('/settings/pricing')) return Response.json(document('settings/pricing', pricing))
      if (call.url.endsWith(':commit')) return Response.json({})
      return memberRoutes(OWNER)(call)
    })
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer owner' }, body: { action: 'admin_update_pricing', patch: { ...AMOUNTS, yearlyEgp: 349.99 }, expected: { ...EXPECTED }, reason: 'تعديل سعر التجديد السنوي' } }, res)
      assert.equal(res.code, 200)
      const writes = JSON.parse(ownerPricing.commits()[0].body).writes
      // 18 Dec 2026: the pricing save now writes the public support-link projection in the same
      // commit (api/promo.js:547, and the reason is in firestore.rules above the settings rule: support
      // buttons read settings/supportLinks so prices never reach a public visitor). The question is
      // unchanged — one commit carrying the price, its audit row, and the projection — so the count is
      // three and each name is checked.
      assert.equal(writes.length, 3)
      assert.ok(writes[0].update.name.endsWith('/settings/pricing'))
      assert.ok(writes[1].update.name.endsWith('/settings/supportLinks'))
      assert.ok(writes[2].update.name.includes('/auditLog/'))
    } finally { ownerPricing.restore() }
  })
})

test('defect 3: revoking a paying customer needs the owner and a written reason', async () => {
  await withServiceAccount(async () => {
    const staff = stubFetch(memberRoutes(STAFF))
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer staff' }, body: { action: 'admin_revoke_sub', uid: 'member-uid-4', reason: 'سبب واضح للسحب' } }, res)
      assert.equal(res.code, 403, 'the settings permission no longer revokes')
      assert.equal(staff.commits().length, 0)
    } finally { staff.restore() }

    const ownerNoReason = stubFetch(memberRoutes(OWNER))
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer owner' }, body: { action: 'admin_revoke_sub', uid: 'member-uid-4' } }, res)
      assert.equal(res.code, 400, 'a revocation with no reason is refused')
      assert.equal(ownerNoReason.commits().length, 0)
    } finally { ownerNoReason.restore() }

    const owner = stubFetch(call => {
      if (call.url.endsWith('/subscriptions/member-uid-4')) return Response.json(document('subscriptions/member-uid-4', { uid: str('member-uid-4'), tier: str('pro'), status: str('active'), expiresAt: str('2027-01-01T00:00:00.000Z') }))
      if (call.url.endsWith(':commit')) return Response.json({})
      return memberRoutes(OWNER)(call)
    })
    try {
      const res = response()
      await promoHandler({ method: 'POST', headers: { authorization: 'Bearer owner' }, body: { action: 'admin_revoke_sub', uid: 'member-uid-4', reason: 'طلب العميل إلغاء الاشتراك' } }, res)
      assert.equal(res.code, 200)
      const writes = JSON.parse(owner.commits()[0].body).writes
      const audit = writes.find(w => w.update.name.includes('/proAuditLogs/'))
      assert.ok(audit, 'the revocation is written down')
      assert.equal(audit.update.fields.reason.stringValue, 'طلب العميل إلغاء الاشتراك')
      assert.equal(audit.update.fields.previous.mapValue.fields.tier.stringValue, 'pro')
    } finally { owner.restore() }
  })
})

test('defect 7: the points ledger row is part of the commit that moves the balance', () => {
  const row = memberPointsLedgerWrite({ root: ROOT, uid: 'member-uid-5', delta: 15, category: 'referral', reason: 'مكافأة دعوة', refId: 'invitee-uid', actor: 'member-uid-5', at: '2026-12-09T00:00:00.000Z' })
  assert.equal(row.currentDocument.exists, false, 'a retried award cannot write the row twice')
  assert.equal(row.update.name, `${ROOT}/pointsLedger/member-uid-5_referral_invitee-uid`)
  assert.equal(row.update.fields.delta.integerValue, '15')
  assert.equal(memberPointsLedgerWrite({ root: ROOT, uid: 'u', delta: 0, refId: 'r', at: 'x' }), null)

  // The two rows for one referral are distinct, and a comment's row cannot collide with the post's.
  const a = memberPointsLedgerWrite({ root: ROOT, uid: 'inviter', delta: 15, category: 'referral', refId: 'invitee', at: 'x' })
  const b = memberPointsLedgerWrite({ root: ROOT, uid: 'invitee', delta: 5, category: 'referral', refId: 'inviter', at: 'x' })
  assert.notEqual(a.update.name, b.update.name)

  const source = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /await writePointsLedger/, 'no award is a second, best-effort request any more')
  assert.doesNotMatch(source, /\/pointsLedger`/, 'nothing POSTs a ledger row on its own')
  // Every award site pushes the row before the commit it belongs to.
  for (const marker of ['postLedger', 'commentLedger', 'referralWrites.push(ledger)']) {
    const at = source.indexOf(marker)
    assert.ok(at > 0, `${marker} must exist`)
    assert.ok(source.indexOf(':commit', at) > at, `${marker} must be pushed before the commit`)
  }
  const referral = source.slice(source.indexOf('const referralWrites'), source.indexOf(':commit', source.indexOf('const referralWrites')))
  assert.match(referral, /ownProfileWrite/)
  assert.match(referral, /communityProfiles\/\$\{rcDoc\.uid\}/)
})

test('pricing input is validated and a moved document refuses the save', () => {
  assert.equal(cleanPricingPatch({ yearlyEgp: 0 }).error.length > 0, true)
  assert.equal(cleanPricingPatch({ yearlyEgp: -5 }).error.length > 0, true)
  assert.equal(cleanPricingPatch({ yearlyEgp: 299.99, paypalUrl: 'http://insecure.example' }).error.length > 0, true)
  const clean = cleanPricingPatch({ monthlyEgp: '34.99', quarterlyEgp: 129, yearlyEgp: 299.99, monthlyUsd: 1.5, quarterlyUsd: 3.5, yearlyUsd: 9.9, showPlans: true, paypalUrl: 'https://paypal.me/rafeeq' })
  assert.equal(clean.patch.yearlyEgp, 299.99)
  assert.equal(clean.patch.showPlans, true)
  assert.equal(pricingMovedSinceRead({ yearlyEgp: 299.99 }, { yearlyEgp: 299.99 }, clean.patch), false)
  assert.equal(pricingMovedSinceRead({ yearlyEgp: 1 }, { yearlyEgp: 299.99 }, clean.patch), true)
  assert.equal(pricingMovedSinceRead({ yearlyEgp: 1 }, null, { yearlyEgp: 299.99 }), true, 'a document that appeared with another price stops the save')
})
