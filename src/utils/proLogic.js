export function computeSubscriptionStatus(sub, nowMs = Date.now()) {
  if (!sub || sub.tier !== 'pro' || sub.status !== 'active' || !sub.expiresAt) {
    return { isPro: false, tier: 'free', daysRemaining: 0, isExpiringSoon: false, startsAt: null, expiresAt: null, packageName: 'الباقة المجانية' }
  }
  const expMs = typeof sub.expiresAt?.toMillis === 'function' ? sub.expiresAt.toMillis() : new Date(sub.expiresAt).getTime()
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return { isPro: false, tier: 'expired', daysRemaining: 0, isExpiringSoon: false, startsAt: sub.startsAt || null, expiresAt: Number.isFinite(expMs) ? new Date(expMs).toISOString() : null, packageName: sub.packageName || 'Pro' }
  }
  const daysRemaining = Math.max(1, Math.ceil((expMs - nowMs) / 86400000))
  return {
    isPro: true,
    tier: 'pro',
    daysRemaining,
    isExpiringSoon: daysRemaining <= 7,
    startsAt: sub.startsAt || null,
    expiresAt: Number.isFinite(expMs) ? new Date(expMs).toISOString() : null,
    packageName: (sub.packageName === 'Admin Grant' ? 'رفيق برو' : sub.packageName) || 'رفيق برو',
    lastCode: sub.lastCode || ''
  }
}
