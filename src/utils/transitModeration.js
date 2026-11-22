export const ROUTE_STATUSES = {
  unconfirmed: { label: 'غير مؤكد', tone: 'gold' },
  community_confirmed: { label: 'مؤكد مجتمعياً', tone: 'emerald' },
  needs_review: { label: 'يحتاج مراجعة', tone: 'coral' },
  verified: { label: 'راجعه فريق رفيق', tone: 'emerald' },
  stale: { label: 'بيانات قديمة', tone: 'neutral' },
  rejected: { label: 'مرفوض', tone: 'coral' }
}

export const REPORT_REASONS = [
  { id: 'inaccurate', label: 'معلومات المسار غير دقيقة' },
  { id: 'fare_change', label: 'تغيير في الأجرة / التعريفة' },
  { id: 'cancelled', label: 'الخط توقف أو اتلغى' },
  { id: 'stops_changed', label: 'تغيير في المحطات أو الوقفات' },
  { id: 'outdated', label: 'معلومات قديمة أو مشبوهة' }
]

export function makeVoteId(routeId, version, uid) {
  return `${routeId}_v${Number(version) || 1}_${uid}`
}

export function computeNextRouteStatus(currentStatus, confirmCount = 0, reportCount = 0) {
  if (currentStatus === 'verified' || currentStatus === 'rejected') return currentStatus
  if (reportCount >= 2) return 'needs_review'
  if (confirmCount >= 3 && reportCount === 0) return 'community_confirmed'
  return 'unconfirmed'
}

export function canSubmitTransitAction(lastActionMs, cooldownMs = 30000, nowMs = Date.now()) {
  if (!lastActionMs) return true
  return nowMs - lastActionMs >= cooldownMs
}

// Route status never verifies a fare: only a separate staff fare review for this exact fare text does.
export const fareReviewed = r => !!(r?.fare && r.fareReview?.verifiedAt && r.fareReview?.evidence && r.fareReview?.fare === String(r.fare).trim())

