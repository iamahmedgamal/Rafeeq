import {paymentStatusMatches} from '../src/admin/paymentStatusReview.js'
import { grantRenewalGrace } from '../server/_renewalGrace.js'
import { submitPaymentReply } from '../server/_paymentReply.js'
import { createHash, randomUUID } from 'node:crypto'
import { PLAY_SCOPE, acknowledgePlaySubscription, allowedPlayProducts, carriedTerm, cleanPlayToken, entitlementFromSubscriptionV2, extendedCarriedTerm, fetchPlaySubscription, isSupersededPurchase, mergedExpiry, playTokenId, termAfterRevoke } from '../server/_playVerify.js'
import { isReceiptImage, isReceiptPdf, MAX_RECEIPT_DATA_URL_CHARS } from '../src/utils/receiptImage.js'
import { getProPlans } from '../src/utils/planPricing.js'
import { savePaymentSubmission } from '../server/_paymentSubmission.js'
import { reviewPayment } from '../server/_paymentReview.js'
import { refundPlan, reinstatePlan } from '../server/_paymentRefund.js'
import { updatePromoStatus } from '../server/_promoStatus.js'
import { ownerOnlyAction, ownerOnlyStatus, permissionForAction } from '../server/_moneyPermissions.js'
import { proProfileWrite } from '../server/_communityProfile.js'
import { applyCors } from '../server/_cors.js'
import { secretMatches, secretMatchReason } from '../server/_statsSnapshot.js'
import { requireStaff } from '../server/_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsDoc, toFsValue, verifyUserToken } from '../server/_firebaseAdmin.js'

// A code that activates Pro is the same entitlement as approving a payment, so minting one is the owner's call,
// and a long code is a decision, not a keystroke: anything past the cap needs the owner to confirm it explicitly.
export const PROMO_MAX_DAYS = 90

// The pricing document is two things at once: the number the app shows a user, and the number
// submit_payment_proof checks a receipt against. A document a staff member can rewrite from the browser cannot
// adjudicate a payment - a settings permission could put the yearly plan at 1 EGP and a 1 EGP receipt would pass.
// firestore.rules refuses every client write to settings/pricing, and this action is the only writer: the owner's,
// the same authority that approves a payment.
export const PRICING_AMOUNT_KEYS = ['monthlyEgp', 'quarterlyEgp', 'yearlyEgp', 'monthlyUsd', 'quarterlyUsd', 'yearlyUsd']

export function cleanPricingPatch(input = {}) {
  const patch = {}
  for (const key of PRICING_AMOUNT_KEYS) {
    const value = Number(input[key])
    if (!Number.isFinite(value) || value <= 0 || value > 100000) return { error: 'كل الأسعار لازم تكون أرقام موجبة.' }
    patch[key] = Math.round(value * 100) / 100
  }
  patch.showPlans = input.showPlans === true
  patch.instapayEnabled = input.instapayEnabled !== false
  patch.paypalEnabled = input.paypalEnabled !== false
  const text = (value, max) => String(value ?? '').trim().slice(0, max)
  patch.instapayHandle = text(input.instapayHandle, 120)
  patch.note = text(input.note, 300)
  const paypalUrl = text(input.paypalUrl, 300)
  if (paypalUrl && !/^https:\/\/[^\s]+$/i.test(paypalUrl)) return { error: 'رابط PayPal لازم يبدأ بـ HTTPS ويكون رابط صالح.' }
  patch.paypalUrl = paypalUrl
  // Why a price moved is part of the record. It is kept beside the before/after values instead of inside the document
  // that a receipt is checked against, so the price document keeps only prices.
  const reason = text(input.reason, 300)
  return { patch, reason }
}

// The owner edited against a copy they read; anything that moved since then stops the save instead of
// overwriting a change they never saw.
// The only part of pricing a public visitor may receive: the two support destinations. Written by
// admin_update_pricing in the same commit as settings/pricing, so the projection can never drift from
// the price of record, and it carries no amounts, note or retired paymentEmails field.
export function supportLinksProjection(patch = {}, updatedAt = '') {
  return {
    instapayHandle: String(patch.instapayHandle || '').trim(),
    paypalUrl: String(patch.paypalUrl || '').trim(),
    updatedAt
  }
}

export function pricingMovedSinceRead(current, expected, patch) {
  const before = expected && typeof expected === 'object' ? expected : {}
  const now = current && typeof current === 'object' ? current : {}
  return Object.keys(patch).some(key => String(now[key] ?? '') !== String(before[key] ?? ''))
}

export function promoDaysGuard(days, ownerConfirmed, what = 'الكود') {
  if (!Number.isInteger(days) || days < 1 || days > 365) return 'المدة لازم تكون بين 1 و365 يوم.'
  if (days > PROMO_MAX_DAYS && ownerConfirmed !== true) return `أقصى مدة ${what} من غير تأكيد إضافي ${PROMO_MAX_DAYS} يوم. الأطول محتاج تأكيد المالك صريح.`
  return ''
}

export const RATE_WINDOW_MS = 15000
export const HOURLY_WINDOW_MS = 3600000
export const HOURLY_MAX_ATTEMPTS = 12
// One floor for a promo code, in one place. The dashboard mints codes and the redemption path spends them, and while the
// two disagreed (four characters at mint, eight at redeem) the dashboard could create a code that could never be spent,
// and every short code already in production answered its holder with "bad format". Eight, not four, because the
// dashboard mints about 50 bits and the floor only decides what a guesser is allowed to try (23 Dec 2026).
export const PROMO_CODE_MIN = 8
export const PROMO_CODE_MAX = 32

export function cleanCode(c) {
  return String(c || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
}

// The shape rule in one function, called by both the mint and the redeem path so the two can never disagree again:
// the dashboard used to accept four characters while redemption refused anything under eight, which minted codes that
// could never be spent. 'format' is "not a code at all" and is answered before any lookup; 'too_short' is a real code
// from before the floor existed and is answered after the lookup, where the reply can tell the holder what to do.
export function promoCodeShape(raw) {
  const code = cleanCode(raw)
  if (code.length < 4 || code.length > PROMO_CODE_MAX) return { code, ok: false, reason: 'format' }
  if (code.length < PROMO_CODE_MIN) return { code, ok: false, reason: 'too_short' }
  return { code, ok: true, reason: '' }
}

// A date-only value («2026-06-30», what <input type="date"> sends) means "through the end of that day in Cairo", not
// midnight UTC: Date.parse gives 00:00Z, which is 02:00 or 03:00 in Cairo, so a campaign valid through 30 June ended 21
// hours early and a start date began hours late. The offset is the winter one (+02:00) and lives here alone: Egypt has
// changed its DST by decree before, and an hour late in summer is a smaller error than a code dying a day early.
const CAIRO_END_OF_DAY = 'T21:59:59.000Z'
const isDateOnly = s => /^\d{4}-\d\d-\d\d$/.test(String(s || '').trim())
export const endOfCairoDay = s => (isDateOnly(s) ? String(s).trim() + CAIRO_END_OF_DAY : s)

// The window check for a code, as one rule so the mint and the redeem side cannot disagree. An unparseable stored date
// is refused rather than skipped: `new Date('bad') < now` is false, so the old check let a broken row redeem for ever.
export function promoWindowProblem({ startsAt = '', expiresAt = '' } = {}, nowMs = Date.now()) {
  if (startsAt) {
    const start = Date.parse(startsAt)
    if (!Number.isFinite(start) || start > nowMs) return 'not-started'
  }
  if (expiresAt) {
    const end = Date.parse(expiresAt)
    if (!Number.isFinite(end) || end < nowMs) return 'expired'
  }
  return ''
}

// May this Google Play purchase token be claimed by this account?
//
// A token bound to another live account cannot move: that is a stolen token, not a purchase. A token released by
// account deletion is different - deletion blanks the uid and stamps accountDeletedAt, the person paid, and Google
// keeps billing them. Refusing it left a paying subscriber with no way back to Pro except cancelling and buying twice
// (independent review, W4-1). A fresh token is claimable unless the purchase itself names a different account.
export function mayClaimPlayToken({ tokenOwner = null, accountId = '', uid = '' } = {}) {
  const bound = tokenOwner && tokenOwner.uid ? String(tokenOwner.uid) : ''
  if (bound) return bound === String(uid)
  const released = !!tokenOwner && !!tokenOwner.accountDeletedAt
  if (released) return true
  return !accountId || String(accountId) === String(uid)
}

export function evaluatePromoRateLimit(record, nowMs = Date.now()) {
  if (!record) {
    return { allowed: true, nextWindowStart: nowMs, nextCount: 1 }
  }
  const lastAttemptMs = Number(record.lastAttemptMs || 0)
  if (nowMs - lastAttemptMs < RATE_WINDOW_MS) {
    return {
      allowed: false,
      reason: 'cooldown',
      retryAfterSec: Math.ceil((RATE_WINDOW_MS - (nowMs - lastAttemptMs)) / 1000)
    }
  }
  const windowStart = Number(record.windowStart || 0)
  const inWindow = nowMs - windowStart < HOURLY_WINDOW_MS
  const currentCount = inWindow ? Number(record.count || 0) : 0
  if (currentCount >= HOURLY_MAX_ATTEMPTS) {
    return {
      allowed: false,
      reason: 'hourly_cap',
      retryAfterSec: Math.ceil((HOURLY_WINDOW_MS - (nowMs - windowStart)) / 1000)
    }
  }
  return {
    allowed: true,
    nextWindowStart: inWindow ? windowStart : nowMs,
    nextCount: currentCount + 1
  }
}

// Propagating the owner's Pro to the family document. Every commit is checked and counted: the callers
// answer the user about his own subscription, and a family that did not get the expiry must not be
// reported as if it had.
async function syncUserFamiliesPro(base, fsHeaders, uid, newExpIso, expectedPrevious='') {
  let failed = 0
  try {
    const fq = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'families' }],
          where: { fieldFilter: { field: { fieldPath: 'memberUids' }, op: 'ARRAY_CONTAINS', value: { stringValue: uid } } },
          limit: 5
        }
      })
    })
    if (!fq.ok) return { ok: false, failed: 1 }
    const rows = await fq.json()
    for (const row of rows) {
      if (!row?.document?.name) continue
      const family = fromFsDoc(row.document)
      if (family.ownerUid!==uid) continue
      if (expectedPrevious ? family.proExpiresAt!==expectedPrevious : Date.parse(family.proExpiresAt)>=Date.parse(newExpIso)) continue
      const write = partialUpdateWrite(row.document.name, {
        proExpiresAt: newExpIso,
        proUpdatedAt: new Date().toISOString()
      }, { updateTime: row.document.updateTime })
      const written = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [write] }) }).catch(() => null)
      if (!written || !written.ok) failed += 1
    }
  } catch { failed += 1 }
  return { ok: failed === 0, failed }
}

// The Play service account, or a refusal that names the variable.
//
// 28 Dec 2026: both Play paths fell back to the Firebase service account whenever the Play key was absent, with a
// ternary that parsed the Play JSON and otherwise used the Firebase account. That fallback is silent and it is only
// correct if
// somebody granted that Firebase account a Play Console role, which is not how the account was created. When it is not,
// Google answers 401/403 to a token that was never allowed, the screen says "unavailable", and a person who has already
// paid in Play does not get Pro. A missing key is a configuration fact and it says so, by name.
const PLAY_SA_ENV = 'PLAY_SERVICE_ACCOUNT_JSON'
function playServiceAccountOrRefuse(res) {
  const raw = process.env[PLAY_SA_ENV]
  const parsed = (() => { try { return raw ? JSON.parse(raw) : null } catch { return null } })()
  if (parsed && typeof parsed.client_email === 'string' && typeof parsed.private_key === 'string') return parsed
  // A code, not prose: the client owns the wording (tests/serverErrorCodesAreTranslated20261217), and the variable is
  // named so the screen can say which one is missing instead of "unavailable".
  res.status(503).json({ error: 'not_configured', code: 'not_configured', envVar: PLAY_SA_ENV })
  return null
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })

  const { action } = req.body || {}
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    // The ack retry job. An unacknowledged Play purchase is refunded by Google after three days and the grant is
    // already on the account, so this branch answers to CRON_SECRET instead of an identity: it is the one caller
    // here that is not a person. Every hour it asks Google to acknowledge; after three days of that failing it asks
    // Google what happened to the money, and only a refund that Google confirms takes the term away. Silence from
    // Google never does: the retry missing is our failure, not the payer's.
    if (action === 'play_ack_retry') {
      const cronSecret = process.env.CRON_SECRET
      // Constant-time, through the helper this repo already uses for its other cron endpoint (money path review, 23 Dec
      // 2026). The secret is long, so this was never the likeliest hole; two comparisons for one secret is still one too
      // many when the safe one is already written.
      if (!secretMatches(req.headers.authorization, cronSecret)) {
        const reason = secretMatchReason(req.headers.authorization, cronSecret)
        console.warn('[cron] play_ack_retry auth refused', { reason })
        return res.status(401).json({ error: 'auth', code: `cron_${reason}` })
      }
      const playSa = playServiceAccountOrRefuse(res)
      if (!playSa) return
      const playAccess = await getGoogleAccessToken(playSa, [PLAY_SCOPE])
      const docRoot = `projects/${sa.project_id}/databases/(default)/documents`
      const pending = await fetch(`${base}:runQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'subscriptions' }],
        where: { fieldFilter: { field: { fieldPath: 'ackPending' }, op: 'EQUAL', value: { booleanValue: true } } },
        limit: 50
      } }) })
      if (!pending.ok) return res.status(503).json({ error: 'تعذر قراءة الاشتراكات المعلقة.', code: 'pending_subscriptions_unread' })
      const rows = await pending.json()
      const nowMs = Date.now(), nowIso = new Date(nowMs).toISOString(), THREE_DAYS = 3 * 864e5
      let acked = 0, revoked = 0, kept = 0, needsOwnerReview = 0, commitFailed = 0
      for (const row of Array.isArray(rows) ? rows : []) {
       // One item's failure is not the cycle's failure: the remaining subscriptions still get their answer, and the
       // count says a write did not land so the run is not green (independent review of 0d366de9, item 2, 24 Dec 2026).
       try {
        const doc = row?.document
        if (!doc?.name) continue
        const sub = fromFsDoc(doc)
        // The document id is the uid, so a record written before this field existed still resolves to its owner.
        const uid = String(sub.uid || doc.name.split('/').pop() || '').trim()
        if (!isSafeId(uid)) continue
        const failedAt = Date.parse(sub.ackFailedAt || '') || 0
        const overThreeDays = failedAt > 0 && nowMs - failedAt >= THREE_DAYS
        const tokenId = String(sub.playTokenId || '').trim()
        const purchaseRes = tokenId ? await fetch(`${base}/playPurchases/${encodeURIComponent(tokenId)}`, { headers: fsHeaders }).catch(() => null) : null
        const purchase = purchaseRes && purchaseRes.ok ? fromFsDoc(await purchaseRes.json()) : null
        const token = String(purchase?.purchaseToken || '')
        if (!token) {
          // There is nothing here to acknowledge with, so no retry can ever succeed. After three days that is the
          // owner's to see, not a row that quietly counts as "kept" every hour.
          if (!overThreeDays) { kept++; continue }
          needsOwnerReview++
          const flagged = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [
            partialUpdateWrite(doc.name, { needsOwnerReview: true, needsOwnerReviewAt: nowIso }, { updateTime: doc.updateTime })
          ] }) }).catch(() => null)
          if (!(flagged && flagged.ok)) commitFailed++
          continue
        }
        const ok = await acknowledgePlaySubscription(String(sub.playProductId || purchase?.productId || ''), token, playAccess).catch(() => false)
        if (ok) {
          acked++
          const cleared = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [
            partialUpdateWrite(doc.name, { ackPending: false, ackedAt: nowIso, needsOwnerReview: false }, { updateTime: doc.updateTime })
          ] }) }).catch(() => null)
          if (!(cleared && cleared.ok)) commitFailed++
          continue
        }
        if (!overThreeDays) { kept++; continue }
        const got = await fetchPlaySubscription(token, playAccess).catch(() => ({ error: 'network' }))
        if (got.error) {
          needsOwnerReview++
          const flagged = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [
            partialUpdateWrite(doc.name, { needsOwnerReview: true, needsOwnerReviewAt: nowIso }, { updateTime: doc.updateTime })
          ] }) }).catch(() => null)
          if (!(flagged && flagged.ok)) commitFailed++
          continue
        }
        const ent = entitlementFromSubscriptionV2(got.data, allowedPlayProducts())
        if (ent.ok) { kept++; continue }
        if (isSupersededPurchase(got.data, ent)) {
          // Google replaced this token with a newer one for the same subscription (an upgrade, a downgrade or a
          // resubscribe). The replacement token holds the live term, so this is not a refund: the record is marked
          // as replaced and the term stays where it is.
          kept++
          const marked = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [
            partialUpdateWrite(doc.name, { ackPending: false, supersededAt: nowIso, supersededReason: 'linked_purchase_token' }, { updateTime: doc.updateTime })
          ] }) }).catch(() => null)
          if (!(marked && marked.ok)) commitFailed++
          continue
        }
        revoked++
        const auditId = `play_ack_${uid}_${nowMs}`
        // The refund takes the Play term. A receipt-paid term that ran longer is put back rather than wiped, and
        // when there is one the account keeps Pro and the profile is left alone.
        const term = termAfterRevoke(sub, nowMs)
        const keepPro = term.tier === 'pro'
        const writes = [
          partialUpdateWrite(doc.name, { tier: term.tier, status: term.status, expiresAt: term.expiresAt, source: term.source, ackPending: false, revokedAt: nowIso, revokedReason: ent.reason || 'not_active' }, { updateTime: doc.updateTime }),
          partialUpdateWrite(`${docRoot}/proAuditLogs/${auditId}`, { action: keepPro ? 'play_ack_revoke_carried' : 'play_ack_revoke', uid, reason: ent.reason || 'not_active', state: ent.state || '', at: nowIso }, { exists: false })
        ]
        if (!keepPro) writes.push(await proProfileWrite({ base, headers: fsHeaders, name: `${docRoot}/communityProfiles/${uid}`, uid, isPro: false }))
        const pulled = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) }).catch(() => null)
        if (!(pulled && pulled.ok)) commitFailed++
       } catch (e) {
         commitFailed++
         console.error('[play_ack]', row?.document?.name || 'unknown', e?.message || e)
       }
      }
      // A refused write means the hour did nothing, and a green run would hide that. The next run retries the same
      // records, so this answers a failure without losing anything.
      return res.status(commitFailed ? 500 : 200).json({ ok: commitFailed === 0, acked, revoked, kept, needsOwnerReview, commitFailed })
    }

    if (action === 'play_verify') {
      const user = await verifyUserToken(req)
      if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
      if (user.isAnonymous || !user.email || !user.emailVerified) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل الأول', code: 'login_required' })
      const purchaseToken = cleanPlayToken(req.body.purchaseToken)
      if (!purchaseToken) return res.status(400).json({ error: 'بيانات الشراء غير صحيحة' })
      const playSa = playServiceAccountOrRefuse(res)
      if (!playSa) return
      const playAccess = await getGoogleAccessToken(playSa, [PLAY_SCOPE])
      const got = await fetchPlaySubscription(purchaseToken, playAccess)
      if (got.error) return res.status(got.error === 404 || got.error === 410 ? 404 : 503).json({ error: 'تعذر التأكد من الاشتراك من جوجل بلاي. جرّب بعد شوية.' })
      const ent = entitlementFromSubscriptionV2(got.data, allowedPlayProducts())
      if (!ent.ok) return res.status(400).json({ error: 'الاشتراك مش فعّال حالياً على جوجل بلاي', reason: ent.reason })
      // The client names the plan it sold; the term itself still comes from Google. A disagreement about the
      // plan is a bug on one side, and activating either answer would grant a term nobody priced.
      const claimedProduct = String(req.body.productId || '').trim()
      if (claimedProduct && claimedProduct !== ent.productId) return res.status(400).json({ error: 'المنتج مش مطابق للشراء', reason: 'product_mismatch' })
      const nowIso = new Date().toISOString()
      const tokId = playTokenId(purchaseToken)
      const tokRes = await fetch(`${base}/playPurchases/${tokId}`, { headers: fsHeaders })
      const tokDoc = tokRes.ok ? await tokRes.json() : null
      const tokenOwner = tokDoc ? fromFsDoc(tokDoc) : null
      // One rule for both questions, in mayClaimPlayToken: a token bound to another live account cannot move (that is
      // a stolen token), a token released by account deletion can be claimed again (the person paid and Google keeps
      // billing them), and a fresh token cannot name someone else. The account id is asked after the token is read,
      // because a released token still echoes the address that bought it (independent review, W4-1).
      // Coverage, read from the app source rather than assumed (23 Dec 2026): Rafeeq-native main (2.12.0, website build
      // 464, Play 465) sets no obfuscatedExternalAccountId in PlayBilling.kt, ProPaywall.kt or ProWall.kt, and the
      // published APK (2.11.1, build 458) has none either - so this check passes on every real purchase today and only
      // bites once a client starts sending it. When it does arrive, mayClaimPlayToken compares it to the raw uid, not a
      // hash. The absence is logged on every purchase so the real coverage can be measured before the check is tightened;
      // refusing the absence now would break people who are paying (decision, 23 Dec 2026: implement, do not remove).
      // The native repo's fix/claude-pass branch (414 commits ahead of main, 23 Dec 2026) already sends it: PlayBilling.kt
      // sets setObfuscatedAccountId(obfuscatedAccountId) and ProPaywall passes the raw uid, so the value starts arriving
      // when that branch ships - not never.
      if (!ent.accountId) {
        // A purchase token is a secret: anyone holding it can claim the subscription. The line names the purchase by a
        // short hash so it can still be tied to a record, and never by the token itself (23 Dec 2026).
        const fingerprint = createHash('sha256').update(tokId).digest('hex').slice(0, 8)
        console.warn('[play] purchase arrived with no obfuscatedExternalAccountId', { uid: user.uid, productId: ent.productId, tokenFingerprint: fingerprint })
      }
      if (!mayClaimPlayToken({ tokenOwner, accountId: ent.accountId, uid: user.uid })) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })
      // An upgrade, downgrade or resubscribe issues a new token linked to the one it replaces. The link is the
      // same subscription, so it cannot move to a second account, and the replaced token is marked as replaced.
      const linkedToken = ent.linkedToken ? cleanPlayToken(ent.linkedToken) : ''
      const linkedId = linkedToken ? playTokenId(linkedToken) : ''
      const linkedRes = linkedId ? await fetch(`${base}/playPurchases/${linkedId}`, { headers: fsHeaders }) : null
      if (linkedRes && !linkedRes.ok && linkedRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة سجل الشراء', code: 'purchase_record_unread' })
      const linkedDoc = linkedRes && linkedRes.ok ? await linkedRes.json() : null
      const linkedOwner = linkedDoc ? fromFsDoc(linkedDoc) : null
      // The same rule for the token this one replaced.
      if (!mayClaimPlayToken({ tokenOwner: linkedOwner, uid: user.uid })) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })
      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
      if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك الحالي', code: 'subscription_unread' })
      const subDoc = subRes.ok ? await subRes.json() : null
      const curSub = subDoc ? fromFsDoc(subDoc) : null
      const expiresAt = mergedExpiry(ent.expiresAt, curSub)
      // A receipt-paid term that runs longer than this Play purchase is carried, not overwritten: the two
      // payments are separate and a Play refund may only take the Play term back.
      const carried = carriedTerm(curSub, ent.expiresAt)
      const startsAt = (curSub?.tier === 'pro' && curSub.startsAt) || ent.startsAt || nowIso
      const docBase = `projects/${sa.project_id}/databases/(default)/documents`
      const writes = [
        { currentDocument: tokDoc ? { updateTime: tokDoc.updateTime } : { exists: false }, update: { name: `${docBase}/playPurchases/${tokId}`, fields: toFsDoc({ uid: user.uid, productId: ent.productId, lastVerifiedAt: nowIso, state: ent.state, test: Boolean(ent.test), purchaseToken, ...(linkedToken ? { linkedPurchaseToken: linkedToken } : {}) }) } },
        { currentDocument: subDoc ? { updateTime: subDoc.updateTime } : { exists: false }, update: { name: `${docBase}/subscriptions/${user.uid}`, fields: { uid: toFsValue(user.uid), email: toFsValue(user.email), tier: toFsValue('pro'), packageName: toFsValue('Pro'), status: toFsValue('active'), startsAt: toFsValue(startsAt), expiresAt: toFsValue(expiresAt), source: toFsValue('google_play'), playProductId: toFsValue(ent.productId), playTest: toFsValue(Boolean(ent.test)), playTokenId: toFsValue(tokId), playExpiresAt: toFsValue(ent.expiresAt), carriedOverExpiresAt: toFsValue(carried?.expiresAt || ''), carriedOverSource: toFsValue(carried?.source || ''), ackPending: toFsValue(Boolean(ent.needsAck)), updatedAt: toFsValue(nowIso) } } }
        // No communityProfiles write here. A partial update on a document that does not exist CREATES it with those two
        // fields only, and api/community.js then takes its "profile exists" branch forever - so a paying subscriber who
        // had not opened the community yet ended up with a public profile with no name, no counts and no createdAt. The
        // community already reads Pro from the subscription on every request, so it does not need this write at all
        // (money path review, 23 Dec 2026).
      ]
      // The replaced token is written as replaced in the same commit as the grant, so the hourly retry reads an
      // upgrade as an upgrade instead of finding a dead purchase on an account that is paying.
      if (linkedDoc) writes.push(partialUpdateWrite(`${docBase}/playPurchases/${linkedId}`, { supersededBy: tokId, supersededAt: nowIso }, { updateTime: linkedDoc.updateTime }))
      const commit = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!commit.ok) return res.status(409).json({ error: 'تعذر تفعيل الاشتراك، حاول مرة أخرى' })
      // The grant above is committed already. Google refunds an unacknowledged purchase after three days, so the
      // outcome is written down instead of thrown away and the hourly job in this file picks it up.
      const acked = ent.needsAck ? await acknowledgePlaySubscription(ent.productId, purchaseToken, playAccess).catch(() => false) : true
      let ackMarked = acked
      if (!acked) {
        const marked = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docBase}/subscriptions/${user.uid}`, { ackPending: true, ackFailedAt: nowIso })
        ] }) }).catch(() => null)
        ackMarked = Boolean(marked && marked.ok)
      }
      return res.status(200).json({ ok: true, tier: 'pro', packageName: 'Pro', startsAt, expiresAt, source: 'google_play', test: Boolean(ent.test), ackPending: !acked, ackMarked })
    }

    if (action === 'redeem') {
      const user = await verifyUserToken(req)
      if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
      // Anonymous sessions are unlimited and free, so they would bypass the per-account attempt limit.
      if (user.isAnonymous || !user.email || !user.emailVerified) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل الأول عشان تفعّل الكود', code: 'login_required' })
      const now = Date.now()
      const nowIso = new Date(now).toISOString()

      // Persistent Firestore-backed rate limiting across serverless instances
      const rlId = `promo_${user.uid}`
      const rlRes = await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}`, { headers: fsHeaders })
      const rlRaw = rlRes.ok ? await rlRes.json() : null
      const rlRecord = rlRaw ? fromFsDoc(rlRaw) : null
      const rlEval = evaluatePromoRateLimit(rlRecord, now)
      if (!rlEval.allowed) {
        return res.status(429).json({
          error: rlEval.reason === 'hourly_cap'
            ? 'تم تجاوز الحد الأقصى لمحاولات تفعيل الأكواد، حاول لاحقاً'
            : 'محاولات سريعة جداً، انتظر ثواني وحاول تاني',
          retryAfterSec: rlEval.retryAfterSec
        })
      }

      // Atomic: two parallel requests cannot both pass the same window (precondition on the read version).
      const rlCommit = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [{
            currentDocument: rlRaw?.updateTime ? { updateTime: rlRaw.updateTime } : { exists: false },
            update: {
              name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${rlId}`,
              fields: toFsDoc({ uid: user.uid, windowStart: rlEval.nextWindowStart, count: rlEval.nextCount, lastAttemptMs: now, updatedAt: nowIso })
            }
          }]
        })
      })
      if (!rlCommit.ok) return res.status(429).json({ error: 'محاولات متزامنة سريعة، انتظر لحظة وجرّب تاني' })

      const shape = promoCodeShape(req.body.code)
      const code = shape.code
      // Shape first so an empty or absurd value never reaches the database. The length floor is answered after the
      // lookup instead: a code minted before the floor existed (4-7 characters) is a real code, and telling its holder
      // "bad format" is a dead end they cannot act on. A short code that does not exist gets the same answer as any
      // other missing code, so the reply still does not say which codes are real.
      if (shape.reason === 'format') return res.status(400).json({ error: 'صيغة الكود غير صحيحة' })

      // One answer for a code that does not exist, one that belongs to someone else, and one that is stopped: a
      // different reply for each told a guesser which codes are real (money path review, 23 Dec 2026).
      const NOT_AVAILABLE = 'كود الخصم غير موجود أو مش متاح'
      const promoRes = await fetch(`${base}/promoCodes/${encodeURIComponent(code)}`, { headers: fsHeaders })
      if (!promoRes.ok) return res.status(404).json({ error: NOT_AVAILABLE })
      if (shape.reason === 'too_short') {
        // The code exists and is real: say what to do about it instead of a silent refusal.
        return res.status(409).json({ error: 'الكود ده قديم وأقصر من ٨ حروف، فمش بيتصرف. اطلب من المالك كود جديد.', code: 'legacy_short_code' })
      }
      const promoDoc = await promoRes.json()
      const promo = fromFsDoc(promoDoc)

      if (promo.reservedForUid && promo.reservedForUid !== user.uid) return res.status(404).json({ error: NOT_AVAILABLE })
      if (!promo.active || promo.paused || promo.revoked) return res.status(404).json({ error: NOT_AVAILABLE })
      // One window rule for mint and redeem, and it fails closed: a stored date that cannot be parsed is refused, not
      // skipped (independent review, W4-2).
      const windowProblem = promoWindowProblem({ startsAt: promo.startsAt, expiresAt: promo.expiresAt }, now)
      if (windowProblem === 'not-started') return res.status(400).json({ error: 'الكود لم يبدأ تفعيله بعد' })
      if (windowProblem === 'expired') return res.status(400).json({ error: 'انتهت صلاحية هذا الكود' })
      if ((promo.usedCount || 0) >= (promo.maxUses || 1)) return res.status(400).json({ error: 'تم استنفاد الحد الأقصى لاستخدام الكود' })

      const redId = `${code}_${user.uid}`
      const redCheck = await fetch(`${base}/promoRedemptions/${encodeURIComponent(redId)}`, { headers: fsHeaders })
      if (redCheck.ok) return res.status(400).json({ error: 'لقد استخدمت هذا الكود من قبل' })

      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
      if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك الحالي', code: 'subscription_unread' })
      const subDoc = subRes.ok ? await subRes.json() : null
      const curSub = subDoc ? fromFsDoc(subDoc) : null
      // The create path caps a code at 365 days (promoDaysGuard), but redemption must not trust the
      // stored document: a legacy or hand-edited row with a huge or fractional duration would grant
      // a term nobody approved. Anything outside the create-time bounds is refused, not clamped.
      const days = Number(promo.durationDays || 30)
      if (!Number.isInteger(days) || days < 1 || days > 365) return res.status(400).json({ error: 'هذا الكود متوقف حالياً' })
      const active = curSub?.tier === 'pro' && curSub.status === 'active' && Date.parse(curSub.expiresAt) > now
      const baseStart = active ? Date.parse(curSub.expiresAt) : now
      const startsAt = (active && curSub.startsAt) || nowIso
      const expiresAt = new Date(baseStart + days * 86400000).toISOString()

      const commitBody = {
        writes: [
          partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/promoCodes/${code}`, { usedCount: (promo.usedCount || 0) + 1 }, { updateTime: promoDoc.updateTime }),
          {
            currentDocument: { exists: false },
            update: {
              name: `projects/${sa.project_id}/databases/(default)/documents/promoRedemptions/${redId}`,
              fields: {
                code: toFsValue(code),
                uid: toFsValue(user.uid),
                email: toFsValue(user.email),
                packageName: toFsValue(promo.packageName || 'Pro'),
                durationDays: toFsValue(days),
                redeemedAt: toFsValue(nowIso)
              }
            }
          },
          // Partial update, not a document replace: a full write here wiped the Play fields
          // (playTokenId, carried term, ackPending) off a paying account that redeemed a code,
          // and the ack-retry/refund accounting lost the purchase it was tracking.
          partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/subscriptions/${user.uid}`, {
            uid: user.uid,
            email: user.email,
            tier: 'pro',
            packageName: promo.packageName || 'Pro',
            status: 'active',
            startsAt,
            expiresAt,
            lastCode: code,
            updatedAt: nowIso,
            // A code redeemed on top of a Play purchase is a term of its own. carriedTerm reads carriedOverExpiresAt
            // for a google_play subscription, so leaving it alone meant a later refund took the code's days with it and
            // the person lost days they had paid for or been given (money path review, 23 Dec 2026).
            ...(String(curSub?.source || '') === 'google_play' ? { carriedOverExpiresAt: expiresAt, carriedOverSource: 'promo' } : {})
          }, subDoc ? { updateTime: subDoc.updateTime } : { exists: false }),
          // Same reason as the Play path above: a two-field profile created here is a public profile without a name,
          // and api/community.js computes Pro from the subscription anyway (money path review, 23 Dec 2026).
        ]
      }

      const commitRes = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify(commitBody) })
      if (!commitRes.ok) return res.status(409).json({ error: 'تعذر تفعيل الكود، حاول مرة أخرى' })
      await fetch(`${base}/proAuditLogs`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ fields: { action: { stringValue: 'redeem' }, uid: { stringValue: String(user.uid) }, at: { stringValue: new Date().toISOString() } } }) }).catch(() => {})
      // The web client syncs the family itself, the native client does not; the server does it
      // for both and reports it, so a family never silently keeps the old expiry.
      const familySync = await syncUserFamiliesPro(base, fsHeaders, user.uid, expiresAt)
    return res.status(200).json({ ok: true, tier: 'pro', packageName: promo.packageName || 'Pro', startsAt, expiresAt, familySynced: familySync.ok })
    }

    if(action==='reply_payment_request'){
      const user=await verifyUserToken(req)
      if(!user?.emailVerified||user.isAnonymous)return res.status(401).json({error:'سجّل الدخول بحساب ببريد مؤكد.'})
      const result=await submitPaymentReply({base,root:`projects/${sa.project_id}/databases/(default)/documents`,headers:fsHeaders,uid:user.uid,body:req.body})
      return res.status(result.status).json(result.error?{error:result.error}:{ok:true,duplicate:Boolean(result.duplicate)})
    }

    if (action === 'submit_payment_proof') {
      const user = await verifyUserToken(req)
      if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
      if (user.isAnonymous || !user.email || !user.emailVerified) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل الأول لإرسال إثبات الدفع' })
      const { days, method, amount, payerAccount = '', receiptData = '', submissionId = '' } = req.body || {}
      const pricesRes = await fetch(`${base}/settings/pricing`, { headers: fsHeaders })
      if (!pricesRes.ok) {
        return res.status(pricesRes.status === 404 ? 409 : 503).json({ error: 'خطط الدفع غير متاحة حالياً' })
      }
      const pricing = fromFsDoc(await pricesRes.json())
      if (pricing.showPlans !== true) return res.status(409).json({ error: 'خطط الدفع غير متاحة حالياً' })
      const plan = getProPlans(pricing).find(item => item.days === days)
      const isPaypal = method === 'PayPal (USD)'
      if (!plan || (!isPaypal && method !== 'InstaPay (EGP)')) {
        return res.status(400).json({ error: 'اختر باقة وطريقة دفع صالحتين' })
      }
      if (pricing[isPaypal ? 'paypalEnabled' : 'instapayEnabled'] === false) return res.status(409).json({ error:'طريقة الدفع غير متاحة حاليًا.' })
      const currency = isPaypal ? 'USD' : 'EGP'
      const price = isPaypal ? plan.usd : plan.egp
      if (Number(amount) !== price) {
        return res.status(409).json({ error: 'تغيّر سعر الباقة. حدّث الصفحة وتواصل مع الدعم إذا كنت قد حوّلت المبلغ.' })
      }
      const cleanPayer = String(payerAccount || '').trim().slice(0, 120)
      if (cleanPayer.length < 2) return res.status(400).json({ error: 'اكتب حساب إنستا باي أو إيميل باي بال اللي حوّلت منه' })
      // The app form is receipt only: the transfer reference is read by the owner at approval, off the
      // receipt and the receiving account, and it is the key that stops one payment being activated twice.
      // Size first, shape second: a well-formed receipt that is too large for the document it lands in is a 413 that says
      // so, and only a value that is not a receipt at all is a 400. Before this, an oversized receipt came back as
      // "attach a valid image or PDF within the allowed size", which does not tell the payer what to change (23 Dec 2026).
      const receiptLooksRight = typeof receiptData === 'string' && /^data:(?:image\/(?:jpeg|png|webp|gif|avif|bmp)|application\/pdf);base64,/.test(receiptData)
      if (receiptLooksRight && receiptData.length > MAX_RECEIPT_DATA_URL_CHARS) {
        return res.status(413).json({ error: 'الإيصال أكبر من الحجم اللي بنقدر نحفظه. اقصّ الجزء اللي فيه التحويل أو صغّر الصورة وجرّب تاني.', code: 'receipt_too_large' })
      }
      const cleanReceipt = isReceiptImage(receiptData) || isReceiptPdf(receiptData) ? receiptData : ''
      if (receiptData && !cleanReceipt && !receiptLooksRight) return res.status(400).json({ error: 'ارفق صورة إيصال أو PDF صالح.', code: 'receipt_invalid' })
      if (!cleanReceipt) return res.status(400).json({ error:'ارفق صورة إيصال أو PDF صالح في حدود الحجم المسموح.', code: 'receipt_missing' })
      if (submissionId && !isSafeId(submissionId)) return res.status(400).json({ error: 'معرّف محاولة الدفع غير صالح' })
      const nowIso = new Date().toISOString()
      let prof = {}
      const pr = await fetch(`${base}/communityProfiles/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
      if (pr.ok) prof = fromFsDoc(await pr.json())
      const result = await savePaymentSubmission({ base, headers: fsHeaders, projectId:sa.project_id, proof: {
        submissionId, uid: user.uid, email: user.email, displayName: String(prof.displayName || user.name || ''),
        username: String(prof.username || ''), plan: plan.label, planLabel: plan.label, days: plan.days,
        method, amount: price, currency, payerAccount: cleanPayer, txRef: '',
        receiptData: cleanReceipt, createdAt: nowIso
      } })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true, requestId: result.requestId, duplicate: !!result.duplicate, previousStatus: result.previousStatus || '' })
    }

    if(action==='admin_grant_renewal_grace'){
      const staff=await requireStaff(req,['payments','settings'])
      if(!staff.ok)return res.status(staff.status).json({error:staff.error})
      const result=await grantRenewalGrace({base,root:`projects/${sa.project_id}/databases/(default)/documents`,headers:fsHeaders,staff,body:req.body})
      const familySync=result.graceUntil?await syncUserFamiliesPro(base,fsHeaders,result.uid,result.graceUntil):{ok:true,failed:0}
      return res.status(result.status).json(result.error?{error:result.error}:{ok:true,graceUntil:result.graceUntil,familySynced:familySync.ok})
    }

    if (action === 'admin_review_payment') {
      // Approving and rejecting are both money outcomes: the payments box, or the owner. A settings member used to be
      // able to reject a real transfer through this line, and a rejection never reopens (money path review, 24 Dec 2026).
      const staff = await requireStaff(req, permissionForAction(action))
      if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
      const { requestId, decision, confirmedTransfer, verifiedReference } = req.body || {}
      const reviewed = await reviewPayment({ base, projectId: sa.project_id, headers: fsHeaders, staff, requestId, decision, confirmedTransfer, verifiedReference })
      if (reviewed.error) return res.status(reviewed.status).json({ error: reviewed.error })
      let familySynced=true
      if(reviewed.clearedGrace){const cleared=await syncUserFamiliesPro(base,fsHeaders,reviewed.uid,reviewed.clearedGrace.expiresAt,reviewed.clearedGrace.was);familySynced=familySynced&&cleared.ok}
      if (reviewed.result.expiresAt) {
        const renewed=await syncUserFamiliesPro(base, fsHeaders, reviewed.uid, reviewed.result.expiresAt)
        familySynced=familySynced&&renewed.ok
      }
      return res.status(reviewed.status).json({...reviewed.result,familySynced})
    }

    // Staff actions
    // admin_update_payment changes a payment's status, and a status can take Pro away (refunded revokes the plan) or
    // give it (activated). That is the payments permission, not the content-settings one: a member with settings alone
    // could withdraw Pro from a paying account through this door after the isTest door was closed (23 Dec 2026).
    const staff = await requireStaff(req, permissionForAction(action))
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })

    // Minting Pro - as a code or as an extension - is the owner's decision, the same as approving a payment.
    if (['admin_create', 'admin_extend'].includes(action) && staff.role !== 'owner') {
      return res.status(403).json({ error: 'إنشاء أكواد البرومو وتمديد Pro محتاج المالك.' })
    }

    if (action === 'admin_update_pricing') {
      // The price of record is the owner's to set (see cleanPricingPatch above). Staff with the settings permission
      // can still read the plans; only the owner can move a number a payment is checked against.
      if (staff.role !== 'owner') return res.status(403).json({ error: 'تعديل الأسعار محتاج المالك.' })
      const cleaned = cleanPricingPatch(req.body?.patch || {})
      if (cleaned.error) return res.status(400).json({ error: cleaned.error })
      const patch = cleaned.patch
      // A save that moves a price has to say why: the row is what a later reader (or an auditor) has instead of a
      // conversation nobody wrote down. A save that changes no amount may leave it empty.
      const amountsMoved = PRICING_AMOUNT_KEYS.some(key => String(req.body?.expected?.[key] ?? '') !== String(patch[key] ?? ''))
      // The console sends the reason beside the patch (body.reason), not inside it: the patch is written to the price
      // document as it is, and a reason is a note on the change, not a price. Accept either shape.
      const reason = String(req.body?.reason ?? '').trim().slice(0, 300) || cleaned.reason || ''
      if (amountsMoved && reason.length < 5) return res.status(400).json({ error: 'تغيير أي سعر محتاج سبب مكتوب (5 حروف على الأقل) بيتسجل في سجل التدقيق.' })
      const curRes = await fetch(`${base}/settings/pricing`, { headers: fsHeaders })
      if (!curRes.ok && curRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الأسعار الحالية', code: 'current_prices_unread' })
      const curRaw = curRes.ok ? await curRes.json() : null
      const cur = curRaw ? fromFsDoc(curRaw) : {}
      if (pricingMovedSinceRead(cur, req.body?.expected, patch)) {
        return res.status(409).json({ error: 'إعدادات الأسعار أو حسابات الاستلام اتغيّرت من نسخة تانية. ألغِ المراجعة وحدّث المصدر قبل المحاولة.' })
      }
      const nowIso = new Date().toISOString()
      const docPath = `projects/${sa.project_id}/databases/(default)/documents`
      const auditFields = {}
      for (const key of Object.keys(patch)) auditFields[key] = { before: cur[key] ?? null, after: patch[key] }
      const r = await fetch(`${base}:commit`, {
        method: 'POST', headers: fsHeaders,
        body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docPath}/settings/pricing`, { ...patch, updatedAt: nowIso }, curRaw ? { updateTime: curRaw.updateTime } : { exists: false }),
          partialUpdateWrite(`${docPath}/settings/supportLinks`, supportLinksProjection(patch, nowIso)),
          partialUpdateWrite(`${docPath}/auditLog/${randomUUID()}`, {
            action: 'pricing_update', target: 'settings/pricing', by: staff.email, reason, changes: auditFields, ts: nowIso
          }, { exists: false })
        ] })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر حفظ إعدادات الأسعار. حدّث المصدر وجرّب تاني.' })
      return res.status(200).json({ ok: true, pricing: { ...patch, updatedAt: nowIso } })
    }

    if (action === 'admin_update_code_status') {
      // Owner only: this is the button that takes Pro away from a customer who already paid for it (24 Dec 2026).
      if (ownerOnlyAction(action) && staff.role !== 'owner') {
        return res.status(403).json({ code: 'owner_only_code_status' })
      }
      const { code, field, value, expectedFlags } = req.body || {}
      const changed = await updatePromoStatus({ base, projectId: sa.project_id, headers: fsHeaders, staff, code, field, value, expectedFlags })
      if (changed.error) return res.status(changed.status).json({ error: changed.error })
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_create') {
      const { codes = [], packageName = 'Rafeeq Pro', durationDays = 30, maxUses = 1, startsAt = '', expiresAt = '' } = req.body
      if (!Array.isArray(codes)) return res.status(400).json({ error: 'قائمة الأكواد غير صالحة' })
      const requestedDays = Math.floor(Number(durationDays) || 30)
      const daysError = promoDaysGuard(requestedDays, req.body?.ownerConfirmedLong)
      if (daysError) return res.status(400).json({ error: daysError, maxDays: PROMO_MAX_DAYS })
      const days = requestedDays
      const uses = Math.max(1, Math.min(10000, Math.floor(Number(maxUses) || 1)))
      const validIso = s => (s && Number.isFinite(Date.parse(s)) ? new Date(s).toISOString() : '')
      // The same floor the redemption path uses, and a short code is refused out loud rather than dropped from the list:
      // a code that disappears from a batch of ten is a code the owner thinks exists (23 Dec 2026).
      const shapes = codes.map(promoCodeShape)
      const tooShort = [...new Set(shapes.filter(s => s.reason === 'too_short').map(s => s.code))]
      if (tooShort.length) return res.status(400).json({ error: `الكود لازم ${PROMO_CODE_MIN} حروف على الأقل: ${tooShort.join('، ')}`, code: 'code_too_short', min: PROMO_CODE_MIN })
      const cleanList = [...new Set(shapes.filter(s => s.ok).map(s => s.code))].slice(0, 50)
      if (!cleanList.length) return res.status(400).json({ error: 'لا توجد أكواد صالحة' })
      // A window that ends before it starts mints codes that can never redeem; refuse at mint time. A date that cannot
      // be parsed used to become '' - a code that never expires, with no error to the person who minted it.
      const startIso = validIso(startsAt), endIso = validIso(endOfCairoDay(expiresAt))
      if ((startsAt && !startIso) || (expiresAt && !endIso)) return res.status(400).json({ error: 'تاريخ غير صالح', code: 'invalid_date' })
      if (startIso && endIso && Date.parse(endIso) <= Date.parse(startIso)) return res.status(400).json({ error: 'تاريخ انتهاء الكود لازم يكون بعد تاريخ بدايته.' })
      const nowIso = new Date().toISOString()
      const writes = cleanList.map(code => ({
        currentDocument: { exists: false },
        update: {
          name: `projects/${sa.project_id}/databases/(default)/documents/promoCodes/${code}`,
          fields: {
            code: toFsValue(code),
            packageName: toFsValue(String(packageName || 'Rafeeq Pro').slice(0, 60)),
            durationDays: toFsValue(days),
            maxUses: toFsValue(uses),
            usedCount: toFsValue(0),
            active: toFsValue(true),
            paused: toFsValue(false),
            revoked: toFsValue(false),
            startsAt: toFsValue(startIso || nowIso),
            expiresAt: toFsValue(endIso),
            createdBy: toFsValue(staff.email),
            createdAt: toFsValue(nowIso)
          }
        }
      }))
      writes.push(partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/proAuditLogs/${randomUUID()}`,{action:'admin_create',uid:String(staff.email),createdCount:cleanList.length,at:nowIso},{exists:false}))
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(400).json({ error: 'فشل حفظ الأكواد (ربما يوجد كود مكرر)' })
    return res.status(200).json({ ok: true, created: cleanList.length })
    }

    if (action === 'admin_extend') {
      // Handing out Pro is the owner's call. Reviewing a payment is owner-only (see _paymentReview), so granting
      // the same entitlement through a permission must not be a way around that check.
      if (staff.role !== 'owner') return res.status(403).json({ error: 'منح Pro أو تمديده محتاج المالك.' })
      const { uid, addDays, days } = req.body
      const daysNum = Number(addDays ?? days ?? 30)
      if (!isSafeId(uid)) return res.status(400).json({ error: 'uid مطلوب' })
      // The same ceiling covers an extension: handing out 365 days in one click is the same decision as minting a
      // long code, and it lands on one account instead of a list.
      const extendError = promoDaysGuard(daysNum, req.body?.ownerConfirmedLong, 'التمديد')
      if (extendError) return res.status(400).json({ error: extendError, maxDays: PROMO_MAX_DAYS })
      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(uid)}`, { headers: fsHeaders })
      if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك', code: 'subscription_unread' })
      const raw = subRes.ok ? await subRes.json() : null
      const cur = raw ? fromFsDoc(raw) : {}
      const now = Date.now()
      const nowIso = new Date(now).toISOString()
      const currentExpiry = Date.parse(cur.expiresAt)
      const active = cur.tier === 'pro' && cur.status === 'active' && currentExpiry > now
      const expiresAt = new Date((active ? currentExpiry : now) + daysNum * 86400000).toISOString()
      // The carried term moves with the extension, or the next refund falls back to the old one and the days are gone.
      const carried = extendedCarriedTerm(cur, expiresAt, daysNum, now)
      const docPath = `projects/${sa.project_id}/databases/(default)/documents`
      const response = await fetch(`${base}:commit`, {
        method: 'POST', headers: fsHeaders,
        body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docPath}/subscriptions/${uid}`, {
            uid, email: cur.email || '', tier: 'pro', packageName: cur.packageName || 'Pro (Admin Extended)',
            status: 'active', startsAt: (active && cur.startsAt) || nowIso, expiresAt,
            ...(carried || {}),
            updatedAt: nowIso, extendedBy: staff.email
          }, raw ? { updateTime: raw.updateTime } : { exists: false }),
          await proProfileWrite({ base, headers: fsHeaders, name: `${docPath}/communityProfiles/${uid}`, uid, isPro: true, proAppearanceUntil: expiresAt, now: nowIso }),
          partialUpdateWrite(`${docPath}/proAuditLogs/${randomUUID()}`, {
            action: 'admin_extend', uid, by: staff.email, days: daysNum, at: nowIso
          }, { exists: false }),
          partialUpdateWrite(`${docPath}/auditLog/${randomUUID()}`, {
            action: 'promo_extend', detail: `${uid} (+${daysNum}d)`, by: staff.email, ts: nowIso
          }, { exists: false })
        ] })
      })
      if (!response.ok) return res.status(409).json({ error: 'تعذر تمديد الاشتراك. حدّث القائمة وجرّب تاني.' })
    return res.status(200).json({ ok: true, expiresAt })
    }


    if (action === 'admin_update_payment') {
      const { requestId, status: newStatus, isTest, reason } = req.body || {}
      if (!isSafeId(requestId)) return res.status(400).json({ error: 'requestId غير صالح' })
      if ((isTest !== undefined && typeof isTest !== 'boolean') || (newStatus === undefined && isTest === undefined)) {
        return res.status(400).json({ error: 'اختار تعديل صالح للطلب' })
      }
      if (!reason || String(reason).trim().length < 3) return res.status(400).json({ error: 'يجب كتابة سبب التعديل' })
      const ALLOWED_PAY_STATUS = new Set(['pending', 'processing', 'needs_info', 'completed', 'trial', 'refunded', 'cancelled', 'failed', 'approved', 'rejected'])
      // 'activated' is not a status staff can set; it is only reachable as the undo of a refund, below.
      if (newStatus !== undefined && !ALLOWED_PAY_STATUS.has(newStatus) && newStatus !== 'activated') return res.status(400).json({ error: 'حالة دفع غير صالحة' })
      const curRes = await fetch(`${base}/paymentRequests/${encodeURIComponent(requestId)}`, { headers: fsHeaders })
      if (!curRes.ok) return res.status(404).json({ error: 'الطلب غير موجود' })
      const raw = await curRes.json()
      const cur = fromFsDoc(raw)
      if(req.body.expectedPayment!==undefined&&!paymentStatusMatches(cur,req.body.expectedPayment))return res.status(409).json({error:'بيانات طلب الدفع اتغيرت بعد المراجعة. حدّث القائمة وراجع الطلب تاني.'})
      // Undoing a mistaken refund is the only way back from a settled request. It restores exactly the
      // days that refund took (server/_paymentRefund.js) and never adds a fresh term.
      if (newStatus === 'activated' && cur.status !== 'refunded') return res.status(400).json({ error: 'حالة دفع غير صالحة' })
      const undoingRefund = newStatus === 'activated' && cur.status === 'refunded'
      if (!undoingRefund && (cur.delivered || ['activated', 'code_sent', 'refunded'].includes(cur.status)) && newStatus !== undefined && newStatus !== 'refunded') {
        return res.status(409).json({ error: 'لا يمكن إعادة فتح طلب دفع تمت تسويته' })
      }
      if(cur.renewalGraceUntil&&!cur.delivered&&['rejected','cancelled','failed','refunded'].includes(newStatus)){
        return res.status(409).json({error:'راجع وارفُض طلب التجديد الأول عشان وقف المهلة يتسجّل مع القرار.'})
      }
      const nowIso = new Date().toISOString()
      const patch = { updatedAt: nowIso, updatedBy: staff.email, lastReason: String(reason).trim().slice(0, 200) }
      if (newStatus !== undefined) patch.status = newStatus
      if (newStatus==='needs_info') {
        if (cur.status==='needs_info') return res.status(409).json({ error:'فيه طلب استكمال مفتوح بالفعل.' })
        if (Array.isArray(cur.replies)&&cur.replies.length>=10) return res.status(409).json({error:'الطلب وصل للحد الأقصى من جولات الاستكمال.'})
        patch.infoRequestId=randomUUID()
      }
      // Refunding and activating move money in opposite directions, and both are the owner's alone - the same rule as
      // reviewPayment and admin_revoke_sub. A member may still move a request to rejected/cancelled, which only blocks
      // activation, and that is already refused to non-owners by the status check above.
      if (ownerOnlyStatus(newStatus) && staff.role !== 'owner') {
        if (String(newStatus) === 'completed') {
          // 'completed' says the money arrived without going through the review that requires the transfer reference,
          // and a settled request cannot be reviewed afterwards. Only the owner settles one (money path review, 24 Dec 2026).
          // The code is the answer, not prose: the screen translates it (src/admin/serverErrorText.js), so an English
          // interface does not show an Arabic sentence (17 Dec 2026 ruling, tests/serverErrorCodesOnly20261217.test.mjs).
          return res.status(403).json({ code: 'owner_only_settle' })
        }
        return res.status(403).json({ error: 'سحب الاشتراك أو تفعيله محتاج المالك.', code: 'owner_only_refund' })
      }
      if (isTest !== undefined) {
        // isTest decides whether the request can be activated at all: a real transfer marked as a test can never be
        // approved ("تعذر تفعيل طلب تجريبي"), and a test one marked real passes as paid. The owner is the only role that
        // activates a transfer (server/_paymentReview), so it is the only role that may move this flag - otherwise a
        // member holding just the settings permission could decide a money outcome (money path review, 23 Dec 2026).
        if (staff.role !== 'owner') return res.status(403).json({ error: 'تحويل الطلب بين تجريبي وحقيقي محتاج المالك.', code: 'owner_only_test_flag' })
        patch.isTest = Boolean(isTest)
      }
      const docPath = `projects/${sa.project_id}/databases/(default)/documents`
      // A refund returns the money, so the days that payment bought go back with it, in the same commit
      // as the record change: a request is never marked refunded while its Pro is still running.
      const refunding = newStatus === 'refunded' && cur.status !== 'refunded' && cur.delivered === true
      const writes = []
      let familyExpiry = null
      if (refunding || undoingRefund) {
        if (!isSafeId(cur.uid)) return res.status(400).json({ error: 'الطلب مش مربوط بحساب، فمش ممكن نعدّل اشتراكه.' })
        const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(cur.uid)}`, { headers: fsHeaders })
        if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة اشتراك المستخدم', code: 'user_subscription_unread' })
        const subRaw = subRes.ok ? await subRes.json() : null
        const sub = subRaw ? fromFsDoc(subRaw) : {}
        const plan = undoingRefund ? reinstatePlan({ payment: cur, subscription: sub, nowIso }) : refundPlan({ payment: cur, subscription: sub, nowIso })
        if (undoingRefund && plan.action === 'none') {
          return res.status(409).json({ error: plan.reason === 'subscription-moved-since-refund'
            ? 'الاشتراك اتغيّر بعد الاسترداد، فمش آمن نرجّع الأيام تلقائيًا. راجع اشتراك المستخدم ومدّه من «تمديد Pro» بالمدة الصح.'
            : 'مفيش استرداد مسجّل بأيام على الطلب ده، فمفيش حاجة نرجّعها.' })
        }
        if (plan.action !== 'none') {
          const active = Date.parse(plan.expiresAt) > Date.now()
          const subPatch = undoingRefund
            ? { uid: cur.uid, tier: 'pro', status: 'active', expiresAt: plan.expiresAt, updatedAt: nowIso, refundRestoredAt: nowIso }
            : { expiresAt: plan.expiresAt, updatedAt: nowIso, refundedRequestId: requestId }
          if (plan.action === 'revoke') { subPatch.tier = 'free'; subPatch.status = 'revoked' }
          writes.push(partialUpdateWrite(`${docPath}/subscriptions/${cur.uid}`, subPatch, subRaw ? { updateTime: subRaw.updateTime } : { exists: false }))
          writes.push(await proProfileWrite({ base, headers: fsHeaders, name: `${docPath}/communityProfiles/${cur.uid}`, uid: cur.uid, isPro: active, proAppearanceUntil: active ? plan.expiresAt : '', now: nowIso }))
          if (refunding) {
            patch.refundExpiresAt = plan.expiresAt
            patch.refundPrevExpiresAt = typeof sub.expiresAt === 'string' ? sub.expiresAt : ''
            patch.refundRevokedDays = plan.revokedDays
          } else patch.refundUndoneAt = nowIso
          familyExpiry = { expiresAt: plan.expiresAt, previous: typeof sub.expiresAt === 'string' ? sub.expiresAt : '' }
        }
        // A payment that was settled as a code bought a code: if the code was never used, the refund takes it back.
        if (refunding && cur.sentCode && plan.action === 'none') {
          const codeRes = await fetch(`${base}/promoCodes/${encodeURIComponent(cur.sentCode)}`, { headers: fsHeaders })
          if (codeRes.ok) {
            const codeRaw = await codeRes.json()
            if (!(Number(fromFsDoc(codeRaw).usedCount) > 0)) {
              writes.push(partialUpdateWrite(`${docPath}/promoCodes/${cur.sentCode}`, { revoked: true, active: false, revokedBy: staff.email, revokedAt: nowIso }, { updateTime: codeRaw.updateTime }))
            }
          }
        }
      }
      const history = {
        action: undoingRefund ? 'admin_undo_payment_refund' : 'admin_update_payment', requestId, by: staff.email, reason: patch.lastReason,
        prevStatus: cur.status || 'pending', nextStatus: patch.status ?? cur.status ?? 'pending',
        prevIsTest: Boolean(cur.isTest), nextIsTest: patch.isTest ?? Boolean(cur.isTest),
        subscriptionExpiresAt: patch.refundExpiresAt || patch.refundPrevExpiresAt || '', refundRevokedDays: patch.refundRevokedDays ?? null, ts: nowIso
      }
      const uRes = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docPath}/paymentRequests/${requestId}`, patch, { updateTime: raw.updateTime }),
          partialUpdateWrite(`${docPath}/proAuditLogs/${randomUUID()}`, history, { exists: false }),
          ...writes
        ] })
      })
      if (!uRes.ok) return res.status(409).json({ error: 'تعذر تحديث الطلب. حدّث القائمة وجرّب تاني.' })
      let familySynced = true
      if (familyExpiry) familySynced = (await syncUserFamiliesPro(base, fsHeaders, cur.uid, familyExpiry.expiresAt, familyExpiry.previous)).ok
      return res.status(200).json({ ok: true, requestId, ...patch, familySynced })
    }

    if (action === 'admin_revoke_sub') {
      // Taking Pro away is the same decision as giving it, so it is the owner's, and it is written down: a
      // revocation with no stated reason is not something the customer can be shown.
      if (staff.role !== 'owner') return res.status(403).json({ error: 'سحب Pro محتاج المالك.' })
      const { uid, reason } = req.body || {}
      if (!isSafeId(uid)) return res.status(400).json({ error: 'uid مطلوب' })
      const cleanReason = String(reason || '').trim()
      if (cleanReason.length < 5) return res.status(400).json({ error: 'اكتب سبب سحب الاشتراك (5 حروف على الأقل) وسيتسجّل في سجل Pro.' })
      const nowIso = new Date().toISOString()
      const docPath = `projects/${sa.project_id}/databases/(default)/documents`
      const curRes = await fetch(`${base}/subscriptions/${encodeURIComponent(uid)}`, { headers: fsHeaders })
      if (!curRes.ok && curRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك الحالي', code: 'subscription_unread' })
      const cur = curRes.ok ? fromFsDoc(await curRes.json()) : {}
      const response = await fetch(`${base}:commit`, {
        method: 'POST', headers: fsHeaders,
        body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docPath}/subscriptions/${uid}`, {
            uid, tier: 'free', status: 'revoked', expiresAt: nowIso, updatedAt: nowIso
          }, { exists: true }),
          await proProfileWrite({ base, headers: fsHeaders, name: `${docPath}/communityProfiles/${uid}`, uid, isPro: false, now: nowIso }),
          partialUpdateWrite(`${docPath}/proAuditLogs/${randomUUID()}`, {
            action: 'admin_revoke_sub', uid, by: staff.email, reason: cleanReason.slice(0, 300), at: nowIso,
            previous: { tier: cur.tier || '', status: cur.status || '', expiresAt: cur.expiresAt || '', packageName: cur.packageName || '' }
          }, { exists: false })
        ] })
      })
      if (!response.ok) return res.status(409).json({ error: 'تعذر إلغاء الاشتراك. حدّث القائمة وجرّب تاني.' })
      return res.status(200).json({ ok: true, uid, revoked: true })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    return serverError(res, e)
  }
}
