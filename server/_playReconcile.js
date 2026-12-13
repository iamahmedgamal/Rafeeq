// Server-side reconciliation for Google Play subscriptions.
//
// Verification (action play_verify) only runs when a client opens the app, and the ack retry only looks at records
// whose acknowledgement is pending. Nothing else re-reads a subscription, so a renewal, a refund or a cancellation
// never reaches Firestore on its own. The app decides Pro from the record alone (tier, status and a future
// expiresAt - src/utils/proLogic.js, and firestore.rules hasPro the same way), so a subscriber who renewed dropped
// out of Pro at the old expiry while still paying, and a refund left Pro running until the old expiry.
//
// This module is the decision and nothing else: given the Firestore record and Google's answer, say what the record
// should become. api/promo.js does the reads and the writes. Every answer here is either what Google reported or a
// term the account already holds, never a day Google did not sell.
import { carriedTerm, entitlementFromSubscriptionV2, isSupersededPurchase, termAfterRevoke } from './_playVerify.js'

// When a record is worth asking Google about: its term ends within two hours, or ended within the last day. That is
// where a renewal changes the answer and where a refund has just taken the term away.
export const RECONCILE_BEFORE_MS = 2 * 3600e3
export const RECONCILE_AFTER_MS = 26 * 3600e3

// A Pages Function on the Workers free plan gets 50 subrequests per invocation, and one subscription costs a
// Firestore read, a Google call and a commit. The pass takes the records checked longest ago first, so a longer list
// is covered over successive hours instead of the same ten every run.
export const RECONCILE_MAX_PER_RUN = 10

// How far a single run reads looking for those records: five pages of a hundred. A project with more Google-backed
// subscriptions than this needs a loop outside the request, not a bigger read here.
export const RECONCILE_MAX_SCAN = 500

const iso = ms => new Date(ms).toISOString()
const ms = value => {
  const parsed = Date.parse(String(value || ''))
  return Number.isFinite(parsed) ? parsed : 0
}

// The one-shot renewal grace an owner grants on a request that is being reviewed (server/_renewalGrace.js). It is
// live only for the term it was granted for, and only inside the 72 hours the client accepts. A record inside its
// grace is not revoked by a pass: Google's record has run out, the renewal has not been reviewed yet.
export function liveGraceUntil(sub, nowMs = Date.now()) {
  const until = ms(sub?.graceUntil)
  const grantedFor = ms(sub?.graceForExpiry)
  const expiry = ms(sub?.expiresAt)
  if (!until || !grantedFor || !expiry || grantedFor !== expiry) return 0
  if (until <= nowMs || until > expiry + 72 * 3600e3) return 0
  return until
}

export function isReconcileDue(sub, nowMs = Date.now()) {
  if (sub?.needsOwnerReview === true) return true
  const expiry = ms(sub?.expiresAt)
  // Nothing to reason from is a reason to ask: a record with no readable expiry cannot be judged from here.
  if (!expiry) return true
  return expiry <= nowMs + RECONCILE_BEFORE_MS && expiry >= nowMs - RECONCILE_AFTER_MS
}

// Only the fields that actually move are written. A second pass over the same Google answer changes nothing, which
// is what keeps an hourly run from rewriting every record it looks at.
export function changedFields(current, patch) {
  const out = {}
  const norm = value => (typeof value === 'boolean' ? String(value) : String(value ?? ''))
  for (const [key, value] of Object.entries(patch || {})) {
    if (norm(current?.[key]) !== norm(value)) out[key] = value
  }
  return out
}

// The term ended as far as Google is concerned. What is left is whatever the account already holds: a receipt term
// that runs longer, or a renewal grace an owner granted while a payment is reviewed. Neither is ours to take away.
function termEndedPlan(sub, nowMs, reason, state) {
  const alreadyDown = sub?.tier !== 'pro' || sub?.status !== 'active'
  const grace = liveGraceUntil(sub, nowMs)
  if (alreadyDown && !grace) return { action: 'keep', reason: 'already_inactive', state, patch: {}, changed: {} }
  const revokedAt = sub?.revokedAt || iso(nowMs)
  if (grace) {
    const patch = { tier: 'pro', status: 'active', revokedAt, revokedReason: reason, needsOwnerReview: false }
    return { action: 'grace', reason, state, patch, changed: changedFields(sub, patch) }
  }
  const term = termAfterRevoke(sub, nowMs)
  if (term.tier === 'pro') {
    const patch = { tier: 'pro', status: 'active', expiresAt: term.expiresAt, source: term.source, revokedAt, revokedReason: reason, needsOwnerReview: false }
    return { action: 'carry', reason, state, patch, changed: changedFields(sub, patch) }
  }
  const patch = { tier: 'free', status: 'expired', expiresAt: iso(nowMs), source: sub?.source || 'google_play', revokedAt, revokedReason: reason, needsOwnerReview: false }
  return { action: 'revoke', reason, state, patch, changed: changedFields(sub, patch) }
}

// Google did not answer, or answered with something other than a subscription. Silence never takes a term away. A
// refusal about our own credentials is the owner's to see, not the payer's to pay for. A purchase Google says it has
// no record of is only a revocation once the term we granted has already run out.
export function planWithoutAnswer(sub, error, nowMs = Date.now()) {
  const code = Number(error)
  if (code === 404 || code === 410) {
    const expiry = ms(sub?.expiresAt)
    if (!expiry || expiry <= nowMs) return termEndedPlan(sub, nowMs, 'google_has_no_purchase', 'gone')
    return { action: 'review', reason: 'google_has_no_purchase', state: 'gone', patch: {}, changed: {} }
  }
  if (code === 401 || code === 403) return { action: 'review', reason: 'play_credentials_refused', state: String(code), patch: {}, changed: {} }
  return { action: 'keep', reason: code === 0 ? 'no_purchase_token' : 'google_unavailable', state: String(error || ''), patch: {}, changed: {} }
}

// One answer from Google -> what the record becomes.
export function reconcilePlan({ sub = {}, data, error, allowed = [], nowMs = Date.now() }) {
  if (error) return planWithoutAnswer(sub, error, nowMs)
  const state = String(data?.subscriptionState || '')
  // A token Google replaced (an upgrade, a downgrade or a resubscribe) is not a refund: the replacement carries the
  // live term, and the caller follows the recorded link to it before deciding anything.
  if (isSupersededPurchase(data, null)) return { action: 'superseded', reason: 'linked_purchase_token', state, patch: {}, changed: {} }
  const ent = entitlementFromSubscriptionV2(data, allowed, nowMs)
  if (!ent.ok) return termEndedPlan(sub, nowMs, ent.reason || 'not_active', ent.state || state)
  const playExpiresAt = ent.expiresAt
  // The term is Google's, or the longer one the account already holds: a receipt term carried in the document, or an
  // owner grant that runs past this Play purchase. Nothing here invents a date, and nothing shortens one.
  const carried = carriedTerm(sub, playExpiresAt, nowMs)
  const held = sub?.tier === 'pro' && sub?.status === 'active' && ms(sub?.expiresAt) > nowMs ? ms(sub.expiresAt) : 0
  const expiresAt = iso(Math.max(ms(playExpiresAt), held, carried ? ms(carried.expiresAt) : 0))
  const active = sub?.tier === 'pro' && sub?.status === 'active'
  const patch = {
    tier: 'pro',
    status: 'active',
    packageName: sub?.packageName || 'Pro',
    startsAt: (active && sub?.startsAt) || ent.startsAt || iso(nowMs),
    expiresAt,
    source: 'google_play',
    playProductId: ent.productId,
    playExpiresAt,
    playTest: Boolean(ent.test),
    carriedOverExpiresAt: carried?.expiresAt || '',
    carriedOverSource: carried?.source || '',
    revokedAt: '',
    revokedReason: '',
    needsOwnerReview: false
  }
  return { action: 'active', reason: ent.state, state: ent.state, patch, changed: changedFields(sub, patch) }
}
