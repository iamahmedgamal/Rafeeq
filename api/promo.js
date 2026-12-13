import {paymentStatusMatches} from '../src/admin/paymentStatusReview.js'
import { grantRenewalGrace } from '../server/_renewalGrace.js'
import { submitPaymentReply } from '../server/_paymentReply.js'
import { randomUUID } from 'node:crypto'
import { PLAY_SCOPE, acknowledgePlaySubscription, allowedPlayProducts, carriedTerm, cleanPlayToken, entitlementFromSubscriptionV2, fetchPlaySubscription, isSupersededPurchase, mergedExpiry, playTokenId, termAfterRevoke } from '../server/_playVerify.js'
import { RECONCILE_MAX_PER_RUN, RECONCILE_MAX_SCAN, isReconcileDue, reconcilePlan } from '../server/_playReconcile.js'
import { isReceiptImage, isReceiptPdf } from '../src/utils/receiptImage.js'
import { getProPlans } from '../src/utils/planPricing.js'
import { savePaymentSubmission } from '../server/_paymentSubmission.js'
import { reviewPayment } from '../server/_paymentReview.js'
import { refundPlan, reinstatePlan } from '../server/_paymentRefund.js'
import { updatePromoStatus } from '../server/_promoStatus.js'
import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsDoc, toFsValue, verifyUserToken, firestoreHost } from '../server/_firebaseAdmin.js'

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
  patch.paymentEmails = text(input.paymentEmails, 300)
  patch.note = text(input.note, 300)
  const paypalUrl = text(input.paypalUrl, 300)
  if (paypalUrl && !/^https:\/\/[^\s]+$/i.test(paypalUrl)) return { error: 'رابط PayPal لازم يبدأ بـ HTTPS ويكون رابط صالح.' }
  patch.paypalUrl = paypalUrl
  return { patch }
}

// The owner edited against a copy they read; anything that moved since then stops the save instead of
// overwriting a change they never saw.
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

export function cleanCode(c) {
  return String(c || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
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

// The other direction, and the raise, for a whole run at once. A family's Pro is the owner's term, so a term that
// ends early - a Play refund, a purchase Google no longer honours - has to reach the family document too, or a whole
// family keeps Pro with nothing behind it. Until now proExpiresAt was only ever raised, so a refund left the family
// on Pro until the old expiry.
//
// One query and one write per family that has to move, instead of two subrequests per subscription: a Workers
// free-plan invocation allows fifty subrequests, and the per-record version spent them on families.
async function syncReconciledFamilies(base, fsHeaders, targets) {
  const uids = [...targets.keys()].slice(0, 30)
  if (!uids.length) return { ok: true, updated: 0, failed: 0 }
  let failed = 0, updated = 0
  try {
    const fq = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'families' }],
          where: { fieldFilter: { field: { fieldPath: 'memberUids' }, op: 'ARRAY_CONTAINS_ANY', value: { arrayValue: { values: uids.map(uid => ({ stringValue: uid })) } } } },
          limit: 30
        }
      })
    })
    if (!fq.ok) return { ok: false, updated: 0, failed: 1 }
    const rows = await fq.json()
    for (const row of rows) {
      if (!row?.document?.name) continue
      const family = fromFsDoc(row.document)
      const target = targets.get(String(family.ownerUid || ''))
      if (!target) continue
      const next = Date.parse(String(target.expiresAt || ''))
      const current = Date.parse(String(family.proExpiresAt || '')) || 0
      if (!Number.isFinite(next) || current === next) continue
      // A raise never takes a family term away and a pull never adds one: the family moves only in the direction the
      // owner's own record just moved.
      if (target.direction === 'raise' && current >= next) continue
      if (target.direction === 'lower' && current <= next) continue
      const write = partialUpdateWrite(row.document.name, {
        proExpiresAt: new Date(next).toISOString(),
        proUpdatedAt: new Date().toISOString()
      }, { updateTime: row.document.updateTime })
      const written = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [write] }) }).catch(() => null)
      if (written && written.ok) updated += 1
      else failed += 1
    }
  } catch { failed += 1 }
  return { ok: failed === 0, updated, failed }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const { action } = req.body || {}
  const base = `${firestoreHost()}/v1/projects/${sa.project_id}/databases/(default)/documents`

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
      if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) return res.status(401).json({ error: 'auth' })
      const playSa = process.env.PLAY_SERVICE_ACCOUNT_JSON ? JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON) : sa
      const playAccess = await getGoogleAccessToken(playSa, [PLAY_SCOPE])
      const docRoot = `projects/${sa.project_id}/databases/(default)/documents`
      const pending = await fetch(`${base}:runQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'subscriptions' }],
        where: { fieldFilter: { field: { fieldPath: 'ackPending' }, op: 'EQUAL', value: { booleanValue: true } } },
        limit: 50
      } }) })
      if (!pending.ok) return res.status(503).json({ error: 'تعذر قراءة الاشتراكات المعلقة.' })
      const rows = await pending.json()
      const nowMs = Date.now(), nowIso = new Date(nowMs).toISOString(), THREE_DAYS = 3 * 864e5
      let acked = 0, revoked = 0, kept = 0, needsOwnerReview = 0, commitFailed = 0
      for (const row of Array.isArray(rows) ? rows : []) {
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
        if (!keepPro) writes.push(partialUpdateWrite(`${docRoot}/communityProfiles/${uid}`, { isPro: false, proAppearanceUntil: '' }))
        const pulled = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) }).catch(() => null)
        if (!(pulled && pulled.ok)) commitFailed++
      }
      // A refused write means the hour did nothing, and a green run would hide that. The next run retries the same
      // records, so this answers a failure without losing anything.
      return res.status(commitFailed ? 500 : 200).json({ ok: commitFailed === 0, acked, revoked, kept, needsOwnerReview, commitFailed })
    }

    // The reconciliation pass. Verification only runs when a client opens the app, and the ack retry above only
    // looks at records whose acknowledgement is pending, so a renewal, a refund or a cancellation never reached
    // Firestore on its own. The app decides Pro from the record alone (tier, status, a future expiresAt), so a
    // subscriber who renewed dropped out of Pro at the old expiry while still paying, and a refund kept Pro running.
    // This walks the Google-backed subscriptions and asks Google again, then writes back only what Google reports.
    // A Cloudflare Worker cron calls it with the same CRON_SECRET as the ack retry: no user token can reach it.
    //
    // mode 'due' is the hourly pass (records whose term ends within two hours or ended within the last day), mode
    // 'full' is the daily pass over every Google-backed record. A run reads at most RECONCILE_MAX_PER_RUN records,
    // longest-since-checked first, and answers how many due records it left for the next run: a rotation nobody can
    // see is how a stale subscription survives for weeks.
    if (action === 'play_reconcile') {
      const cronSecret = process.env.CRON_SECRET
      if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) return res.status(401).json({ error: 'auth' })
      const mode = req.body?.mode === 'full' ? 'full' : 'due'
      const playSa = process.env.PLAY_SERVICE_ACCOUNT_JSON ? JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON) : sa
      const playAccess = await getGoogleAccessToken(playSa, [PLAY_SCOPE])
      const docRoot = `projects/${sa.project_id}/databases/(default)/documents`
      const allowed = allowedPlayProducts()
      const nowMs = Date.now(), nowIso = new Date(nowMs).toISOString()
      const rows = []
      // Only a subscription bought on Google carries the token id its purchase record is keyed by. Anything else
      // (a receipt, a code, an owner grant) is not Google's to reconcile and is never touched here.
      for (let offset = 0; offset < RECONCILE_MAX_SCAN; offset += 100) {
        const page = await fetch(`${base}:runQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredQuery: {
          from: [{ collectionId: 'subscriptions' }],
          where: { unaryFilter: { field: { fieldPath: 'playTokenId' }, op: 'IS_NOT_NULL' } },
          limit: 100,
          offset
        } }) }).catch(() => null)
        if (!page || !page.ok) return res.status(503).json({ error: 'تعذر قراءة الاشتراكات.' })
        const batch = (await page.json()).map(row => row?.document).filter(Boolean)
        rows.push(...batch)
        if (batch.length < 100) break
      }
      const scanned = rows.map(doc => ({ doc, sub: fromFsDoc(doc), uid: String(fromFsDoc(doc).uid || doc.name.split('/').pop() || '').trim() }))
        .filter(row => isSafeId(row.uid) && String(row.sub.playTokenId || '').trim())
      const due = scanned.filter(row => mode === 'full' || isReconcileDue(row.sub, nowMs))
      const work = due
        .slice()
        .sort((a, b) => (Date.parse(String(a.sub.lastReconciledAt || '')) || 0) - (Date.parse(String(b.sub.lastReconciledAt || '')) || 0))
        .slice(0, RECONCILE_MAX_PER_RUN)
      const counts = { checked: 0, updated: 0, extended: 0, revoked: 0, carried: 0, graced: 0, superseded: 0, kept: 0, review: 0, commitFailed: 0, familyFailed: 0, familyUpdated: 0 }
      const familyTargets = new Map()
      for (const { doc, sub, uid } of work) {
        counts.checked++
        const tokenId = String(sub.playTokenId || '').trim()
        const purchaseRes = await fetch(`${base}/playPurchases/${encodeURIComponent(tokenId)}`, { headers: fsHeaders }).catch(() => null)
        const purchase = purchaseRes && purchaseRes.ok ? fromFsDoc(await purchaseRes.json()) : null
        let token = String(purchase?.purchaseToken || '')
        let verifiedTokenId = tokenId
        let got = token ? await fetchPlaySubscription(token, playAccess).catch(() => ({ error: 'network' })) : { error: 'no_token' }
        let plan = reconcilePlan({ sub, data: got.data, error: got.error, allowed, nowMs })
        // Google replaced the token (an upgrade, a downgrade or a resubscribe) and the client recorded which one
        // replaced it. The replacement holds the live term, so one hop is followed and never a loop.
        if (plan.action === 'superseded') {
          const nextId = String(purchase?.supersededBy || '').trim()
          const nextRes = nextId ? await fetch(`${base}/playPurchases/${encodeURIComponent(nextId)}`, { headers: fsHeaders }).catch(() => null) : null
          const nextPurchase = nextRes && nextRes.ok ? fromFsDoc(await nextRes.json()) : null
          const nextToken = String(nextPurchase?.purchaseToken || '')
          if (nextToken) {
            const nextGot = await fetchPlaySubscription(nextToken, playAccess).catch(() => ({ error: 'network' }))
            const nextPlan = reconcilePlan({ sub, data: nextGot.data, error: nextGot.error, allowed, nowMs })
            if (nextPlan.action !== 'superseded') { plan = nextPlan; verifiedTokenId = nextId }
          }
        }
        const bookkeeping = { lastReconciledAt: nowIso, lastReconcileMode: mode, lastReconcileState: String(plan.state || plan.reason || '') }
        const audit = (label, extra = {}) => partialUpdateWrite(`${docRoot}/proAuditLogs/play_reconcile_${uid}_${nowMs}`, {
          action: label, uid, mode, reason: plan.reason || '', state: plan.state || '', at: nowIso, ...extra
        }, { exists: false })
        const writes = []
        if (plan.action === 'review') {
          counts.review++
          writes.push(partialUpdateWrite(doc.name, { ...bookkeeping, needsOwnerReview: true, needsOwnerReviewAt: sub.needsOwnerReviewAt || nowIso }, { updateTime: doc.updateTime }))
          writes.push(audit('play_reconcile_review'))
        } else if (plan.action === 'superseded') {
          counts.superseded++
          writes.push(partialUpdateWrite(doc.name, { ...bookkeeping, supersededAt: sub.supersededAt || nowIso, supersededReason: 'linked_purchase_token', needsOwnerReview: true, needsOwnerReviewAt: sub.needsOwnerReviewAt || nowIso }, { updateTime: doc.updateTime }))
          writes.push(audit('play_reconcile_superseded'))
        } else if (plan.action === 'keep' || plan.action === 'active') {
          if (plan.action === 'active' && Object.keys(plan.changed).length) {
            counts.updated++
            if (Date.parse(String(plan.patch.expiresAt || '')) > Date.parse(String(sub.expiresAt || ''))) counts.extended++
            const patch = { ...plan.changed, ...bookkeeping }
            if (verifiedTokenId !== tokenId) patch.playTokenId = verifiedTokenId
            writes.push(partialUpdateWrite(doc.name, patch, { updateTime: doc.updateTime }))
            writes.push(partialUpdateWrite(`${docRoot}/communityProfiles/${uid}`, { isPro: true, proAppearanceUntil: plan.patch.expiresAt, updatedAt: nowIso }))
            writes.push(audit('play_reconcile_active', { expiresAt: plan.patch.expiresAt }))
          } else {
            counts.kept++
            writes.push(partialUpdateWrite(doc.name, bookkeeping, { updateTime: doc.updateTime }))
          }
        } else {
          // grace, carry or revoke: the term Google reports has ended and only what the account already holds is left.
          counts[plan.action === 'grace' ? 'graced' : plan.action === 'carry' ? 'carried' : 'revoked']++
          const patch = { ...plan.changed, ...bookkeeping }
          if (verifiedTokenId !== tokenId) patch.playTokenId = verifiedTokenId
          writes.push(partialUpdateWrite(doc.name, patch, { updateTime: doc.updateTime }))
          if (plan.action !== 'grace') {
            const keepPro = plan.action === 'carry'
            writes.push(partialUpdateWrite(`${docRoot}/communityProfiles/${uid}`, { isPro: keepPro, proAppearanceUntil: keepPro ? plan.patch.expiresAt : '', updatedAt: nowIso }))
          }
          writes.push(audit(`play_reconcile_${plan.action}`, { previous: { tier: sub.tier || '', status: sub.status || '', expiresAt: sub.expiresAt || '' }, expiresAt: plan.patch.expiresAt || '' }))
        }
        const committed = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) }).catch(() => null)
        if (!(committed && committed.ok)) { counts.commitFailed++; continue }
        const nextExpiry = String(plan.patch.expiresAt || '')
        if (plan.action === 'active' && Date.parse(nextExpiry) > Date.parse(String(sub.expiresAt || ''))) {
          familyTargets.set(uid, { expiresAt: nextExpiry, direction: 'raise' })
        }
        // The owner's term moved earlier than the family's: the family's Pro is his, so it ends with his.
        if ((plan.action === 'revoke' || plan.action === 'carry') && Date.parse(nextExpiry) < Date.parse(String(sub.expiresAt || ''))) {
          familyTargets.set(uid, { expiresAt: nextExpiry, direction: 'lower' })
        }
      }
      if (familyTargets.size) {
        const families = await syncReconciledFamilies(base, fsHeaders, familyTargets)
        counts.familyUpdated = families.updated
        if (!families.ok) counts.familyFailed += families.failed
      }
      return res.status(counts.commitFailed ? 500 : 200).json({
        ok: counts.commitFailed === 0,
        mode,
        scanned: scanned.length,
        due: due.length,
        processed: work.length,
        skipped: Math.max(0, due.length - work.length),
        ...counts
      })
    }

    if (action === 'play_verify') {
      const user = await verifyUserToken(req)
      if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
      if (user.isAnonymous || !user.email || !user.emailVerified) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل الأول', code: 'login_required' })
      const purchaseToken = cleanPlayToken(req.body.purchaseToken)
      if (!purchaseToken) return res.status(400).json({ error: 'بيانات الشراء غير صحيحة' })
      const playSa = process.env.PLAY_SERVICE_ACCOUNT_JSON ? JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON) : sa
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
      // The purchase can name the Rafeeq account it was made for. Google echoes it on every verify, so a token
      // bought on one account is refused on another before it is ever bound here: binding on first claim alone
      // let a token work for whoever presented it first rather than for whoever paid.
      if (ent.accountId && ent.accountId !== user.uid) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })
      const tokId = playTokenId(purchaseToken)
      const tokRes = await fetch(`${base}/playPurchases/${tokId}`, { headers: fsHeaders })
      const tokDoc = tokRes.ok ? await tokRes.json() : null
      if (tokDoc && fromFsDoc(tokDoc).uid !== user.uid) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })
      // An upgrade, downgrade or resubscribe issues a new token linked to the one it replaces. The link is the
      // same subscription, so it cannot move to a second account, and the replaced token is marked as replaced.
      const linkedToken = ent.linkedToken ? cleanPlayToken(ent.linkedToken) : ''
      const linkedId = linkedToken ? playTokenId(linkedToken) : ''
      const linkedRes = linkedId ? await fetch(`${base}/playPurchases/${linkedId}`, { headers: fsHeaders }) : null
      if (linkedRes && !linkedRes.ok && linkedRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة سجل الشراء' })
      const linkedDoc = linkedRes && linkedRes.ok ? await linkedRes.json() : null
      if (linkedDoc && fromFsDoc(linkedDoc).uid !== user.uid) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })
      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
      if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك الحالي' })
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
        { currentDocument: subDoc ? { updateTime: subDoc.updateTime } : { exists: false }, update: { name: `${docBase}/subscriptions/${user.uid}`, fields: { uid: toFsValue(user.uid), email: toFsValue(user.email), tier: toFsValue('pro'), packageName: toFsValue('Pro'), status: toFsValue('active'), startsAt: toFsValue(startsAt), expiresAt: toFsValue(expiresAt), source: toFsValue('google_play'), playProductId: toFsValue(ent.productId), playTest: toFsValue(Boolean(ent.test)), playTokenId: toFsValue(tokId), playExpiresAt: toFsValue(ent.expiresAt), carriedOverExpiresAt: toFsValue(carried?.expiresAt || ''), carriedOverSource: toFsValue(carried?.source || ''), ackPending: toFsValue(Boolean(ent.needsAck)), updatedAt: toFsValue(nowIso) } } },
        partialUpdateWrite(`${docBase}/communityProfiles/${user.uid}`, { isPro: true, proAppearanceUntil: expiresAt })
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
      if (user.isAnonymous || !user.email) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل الأول عشان تفعّل الكود', code: 'login_required' })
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

      const code = cleanCode(req.body.code)
      if (code.length < 4 || code.length > 32) return res.status(400).json({ error: 'صيغة الكود غير صحيحة' })

      const promoRes = await fetch(`${base}/promoCodes/${encodeURIComponent(code)}`, { headers: fsHeaders })
      if (!promoRes.ok) return res.status(404).json({ error: 'كود الخصم غير موجود' })
      const promoDoc = await promoRes.json()
      const promo = fromFsDoc(promoDoc)

      if (promo.reservedForUid && promo.reservedForUid !== user.uid) return res.status(404).json({ error: 'كود الخصم غير موجود' })
      if (!promo.active || promo.paused || promo.revoked) return res.status(400).json({ error: 'هذا الكود متوقف حالياً' })
      if (promo.startsAt && new Date(promo.startsAt).getTime() > now) return res.status(400).json({ error: 'الكود لم يبدأ تفعيله بعد' })
      if (promo.expiresAt && new Date(promo.expiresAt).getTime() < now) return res.status(400).json({ error: 'انتهت صلاحية هذا الكود' })
      if ((promo.usedCount || 0) >= (promo.maxUses || 1)) return res.status(400).json({ error: 'تم استنفاد الحد الأقصى لاستخدام الكود' })

      const redId = `${code}_${user.uid}`
      const redCheck = await fetch(`${base}/promoRedemptions/${encodeURIComponent(redId)}`, { headers: fsHeaders })
      if (redCheck.ok) return res.status(400).json({ error: 'لقد استخدمت هذا الكود من قبل' })

      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
      if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك الحالي' })
      const subDoc = subRes.ok ? await subRes.json() : null
      const curSub = subDoc ? fromFsDoc(subDoc) : null
      const days = Math.max(1, Number(promo.durationDays || 30))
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
          {
            currentDocument: subDoc ? { updateTime: subDoc.updateTime } : { exists: false },
            update: {
              name: `projects/${sa.project_id}/databases/(default)/documents/subscriptions/${user.uid}`,
              fields: {
                uid: toFsValue(user.uid),
                email: toFsValue(user.email),
                tier: toFsValue('pro'),
                packageName: toFsValue(promo.packageName || 'Pro'),
                status: toFsValue('active'),
                startsAt: toFsValue(startsAt),
                expiresAt: toFsValue(expiresAt),
                lastCode: toFsValue(code),
                updatedAt: toFsValue(nowIso)
              }
            }
          },
          partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`,{isPro:true,proAppearanceUntil:expiresAt})
        ]
      }

      const commitRes = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify(commitBody) })
      if (!commitRes.ok) return res.status(409).json({ error: 'تعذر تفعيل الكود، حاول مرة أخرى' })
      await fetch(`${base}/proAuditLogs`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ fields: { action: { stringValue: 'redeem' }, uid: { stringValue: String(user.uid) }, at: { stringValue: new Date().toISOString() } } }) }).catch(() => {})
    return res.status(200).json({ ok: true, tier: 'pro', packageName: promo.packageName || 'Pro', startsAt, expiresAt })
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
      const cleanReceipt = isReceiptImage(receiptData) || isReceiptPdf(receiptData) ? receiptData : ''
      if (!cleanReceipt) return res.status(400).json({ error:'ارفق صورة إيصال أو PDF صالح في حدود الحجم المسموح.' })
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
      const staff = await requireStaff(req, ['payments', 'settings'])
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
    const staff = await requireStaff(req, action === 'admin_update_payment' ? ['payments', 'settings'] : 'settings')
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
      const curRes = await fetch(`${base}/settings/pricing`, { headers: fsHeaders })
      if (!curRes.ok && curRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الأسعار الحالية' })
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
          partialUpdateWrite(`${docPath}/auditLog/${randomUUID()}`, {
            action: 'pricing_update', target: 'settings/pricing', by: staff.email, changes: auditFields, ts: nowIso
          }, { exists: false })
        ] })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر حفظ إعدادات الأسعار. حدّث المصدر وجرّب تاني.' })
      return res.status(200).json({ ok: true, pricing: { ...patch, updatedAt: nowIso } })
    }

    if (action === 'admin_update_code_status') {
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
      const cleanList = codes.map(cleanCode).filter(c => c.length >= 4 && c.length <= 32).slice(0, 50)
      if (!cleanList.length) return res.status(400).json({ error: 'لا توجد أكواد صالحة' })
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
            startsAt: toFsValue(validIso(startsAt) || nowIso),
            expiresAt: toFsValue(validIso(expiresAt)),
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
      if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك' })
      const raw = subRes.ok ? await subRes.json() : null
      const cur = raw ? fromFsDoc(raw) : {}
      const now = Date.now()
      const nowIso = new Date(now).toISOString()
      const currentExpiry = Date.parse(cur.expiresAt)
      const active = cur.tier === 'pro' && cur.status === 'active' && currentExpiry > now
      const expiresAt = new Date((active ? currentExpiry : now) + daysNum * 86400000).toISOString()
      const docPath = `projects/${sa.project_id}/databases/(default)/documents`
      const response = await fetch(`${base}:commit`, {
        method: 'POST', headers: fsHeaders,
        body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docPath}/subscriptions/${uid}`, {
            uid, email: cur.email || '', tier: 'pro', packageName: cur.packageName || 'Pro (Admin Extended)',
            status: 'active', startsAt: (active && cur.startsAt) || nowIso, expiresAt,
            updatedAt: nowIso, extendedBy: staff.email
          }, raw ? { updateTime: raw.updateTime } : { exists: false }),
          partialUpdateWrite(`${docPath}/communityProfiles/${uid}`, { isPro: true, proAppearanceUntil:expiresAt, updatedAt: nowIso }),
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
      if (isTest !== undefined) patch.isTest = Boolean(isTest)
      const docPath = `projects/${sa.project_id}/databases/(default)/documents`
      // A refund returns the money, so the days that payment bought go back with it, in the same commit
      // as the record change: a request is never marked refunded while its Pro is still running.
      const refunding = newStatus === 'refunded' && cur.status !== 'refunded' && cur.delivered === true
      const writes = []
      let familyExpiry = null
      if (refunding || undoingRefund) {
        if (!isSafeId(cur.uid)) return res.status(400).json({ error: 'الطلب مش مربوط بحساب، فمش ممكن نعدّل اشتراكه.' })
        const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(cur.uid)}`, { headers: fsHeaders })
        if (!subRes.ok && subRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة اشتراك المستخدم' })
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
          writes.push(partialUpdateWrite(`${docPath}/communityProfiles/${cur.uid}`, { isPro: active, proAppearanceUntil: active ? plan.expiresAt : '', updatedAt: nowIso }))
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
      if (!curRes.ok && curRes.status !== 404) return res.status(503).json({ error: 'تعذر قراءة الاشتراك الحالي' })
      const cur = curRes.ok ? fromFsDoc(await curRes.json()) : {}
      const response = await fetch(`${base}:commit`, {
        method: 'POST', headers: fsHeaders,
        body: JSON.stringify({ writes: [
          partialUpdateWrite(`${docPath}/subscriptions/${uid}`, {
            uid, tier: 'free', status: 'revoked', expiresAt: nowIso, updatedAt: nowIso
          }, { exists: true }),
          partialUpdateWrite(`${docPath}/communityProfiles/${uid}`, { isPro: false, proAppearanceUntil:'', updatedAt: nowIso }),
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
