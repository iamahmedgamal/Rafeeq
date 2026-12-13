// Display only: a stored package name may still carry the Arabic spelling; the stored value is never rewritten.
export const displayPackageName = name => String(name || '').replace(/(?<![\u0621-\u064A])برو(?![\u0621-\u064A])/g, 'Pro') || 'رفيق Pro'

export function computeSubscriptionStatus(sub, nowMs = Date.now()) {
  if (!sub || sub.tier !== 'pro' || sub.status !== 'active' || !sub.expiresAt) {
    return { isPro: false, tier: 'free', daysRemaining: 0, isExpiringSoon: false, startsAt: null, expiresAt: null, packageName: 'الباقة المجانية' }
  }
  const asTime=value=>typeof value?.toMillis==='function'?value.toMillis():Date.parse(value)
  const paidEnd=asTime(sub.expiresAt)
  const graceEnd=asTime(sub.graceUntil)
  const granted=asTime(sub.graceForExpiry)===paidEnd&&graceEnd>paidEnd&&graceEnd<=paidEnd+72*3600_000
  const expMs=granted?graceEnd:paidEnd
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return { isPro: false, tier: 'expired', daysRemaining: 0, isExpiringSoon: false, startsAt: sub.startsAt || null, expiresAt: Number.isFinite(expMs) ? new Date(expMs).toISOString() : null, packageName: sub.packageName ? displayPackageName(sub.packageName) : 'Pro' }
  }
  const daysRemaining = Math.max(1, Math.ceil((expMs - nowMs) / 86400000))
  return {
    isPro: true,
    tier: 'pro',
    inRenewalGrace:granted&&nowMs>=paidEnd,
    daysRemaining,
    isExpiringSoon: daysRemaining <= 7,
    startsAt: sub.startsAt || null,
    expiresAt: Number.isFinite(expMs) ? new Date(expMs).toISOString() : null,
    packageName: displayPackageName(sub.packageName === 'Admin Grant' ? '' : sub.packageName),
    lastCode: sub.lastCode || ''
  }
}
