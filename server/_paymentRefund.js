// A refund returns money, so it must also return the days that money bought.
//
// What a refund does to the subscription:
//   - the refunded payment's own days come off the END of the term;
//   - if those days are the last ones left, the term ends now instead of going negative,
//     so the subscription stops rather than being left active in the past.
// Two payments on one account: each payment added its own days to the end of the running
// term, so refunding one removes exactly that payment's days and leaves the other
// payment's days where they were. A user with two 30-day payments and one refunded keeps
// the 30 days of the payment that was not refunded, and loses only the refunded one.
//
// Undoing a mistaken refund restores the exact expiry the refund replaced, and only when
// the subscription has not moved since. It never adds a fresh term, so a mistake cannot
// turn into a free year.

const DAY_MS = 86400000

const asMs = value => (typeof value?.toMillis === 'function' ? value.toMillis() : Date.parse(value))

export function refundPlan({ payment, subscription, nowIso = new Date().toISOString() }) {
  const now = Date.parse(nowIso)
  const days = Number(payment?.days)
  const expires = asMs(subscription?.expiresAt)
  const paid = subscription?.tier === 'pro' && subscription?.status === 'active' && Number.isFinite(expires) && expires > now
  if (!paid) return { action: 'none', reason: 'no-active-term', expiresAt: '', revokedDays: 0 }
  if (!Number.isFinite(days) || days <= 0) return { action: 'none', reason: 'no-payment-days', expiresAt: '', revokedDays: 0 }
  const remainingMs = expires - now
  const cutMs = days * DAY_MS
  // The whole remaining term was this payment's: stop the subscription now.
  if (cutMs >= remainingMs) return { action: 'revoke', reason: 'refunded-days-were-the-remaining-term', expiresAt: nowIso, revokedDays: Math.round(remainingMs / DAY_MS) }
  const next = expires - cutMs
  return { action: 'shorten', reason: 'refunded-days-removed-from-the-end', expiresAt: new Date(next).toISOString(), revokedDays: days }
}

export function reinstatePlan({ payment, subscription, nowIso = new Date().toISOString() }) {
  const now = Date.parse(nowIso)
  const before = asMs(payment?.refundPrevExpiresAt)
  const after = asMs(payment?.refundExpiresAt)
  if (!Number.isFinite(before) || !Number.isFinite(after)) return { action: 'none', reason: 'no-refund-on-record', expiresAt: '' }
  const current = asMs(subscription?.expiresAt)
  if (!Number.isFinite(current) || Math.abs(current - after) > 1000) return { action: 'none', reason: 'subscription-moved-since-refund', expiresAt: '' }
  // The term the user paid for, put back exactly. If it has already run out while the refund
  // stood, the subscription comes back expired instead of being given new time.
  return { action: 'restore', reason: before > now ? 'refund-was-a-mistake' : 'paid-term-already-elapsed', expiresAt: new Date(before).toISOString() }
}
