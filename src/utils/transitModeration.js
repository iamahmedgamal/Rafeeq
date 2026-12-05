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


export const REPORT_STATUSES = {
  open: { label: 'مفتوح للمراجعة', tone: 'gold' },
  applied: { label: 'اتطبق بعد المراجعة', tone: 'emerald' },
  dismissed: { label: 'اترفض بعد المراجعة', tone: 'coral' }
}

// Only these report reasons can change what riders see, and each maps to exactly one route field.
export const REPORT_FIELD = { fare_change: 'fare', stops_changed: 'stops' }

// The value a reviewed report would write to the route, or null when the proposal cannot be used as it is.
export function proposalValue(reason, proposed) {
  const text = String(proposed || '').trim()
  if (!text) return null
  if (reason === 'fare_change') {
    const fare = text.replace(/\s+/g, ' ').slice(0, 40)
    return /[0-9]/.test(fare) ? fare : null
  }
  if (reason === 'stops_changed') {
    const stops = text.split(/[،,]/).map(s => s.trim()).filter(Boolean).slice(0, 30)
    return stops.length ? stops : null
  }
  return null
}

// Why a reviewer cannot apply this report yet, or the field and value that would change.
export function canApplyReport(report, route) {
  if (!report) return { ok: false, reason: 'البلاغ مش محمّل' }
  if (report.status && report.status !== 'open') return { ok: false, reason: 'البلاغ اتقفل قبل كده' }
  const field = REPORT_FIELD[report.reason]
  if (!field) return { ok: false, reason: 'نوع البلاغ مش بيغيّر بيانات الخط' }
  const value = proposalValue(report.reason, report.proposed)
  if (value === null) return { ok: false, reason: 'المقترح ناقص أو مش صالح' }
  if (!route) return { ok: false, reason: 'الخط مش محمّل في القائمة' }
  if (field === 'fare' && String(route.fare || '').trim() === String(value)) return { ok: false, reason: 'الأجرة المقترحة هي المعروضة بالفعل' }
  if (field === 'stops' && JSON.stringify(route.stops || []) === JSON.stringify(value)) return { ok: false, reason: 'المحطات المقترحة هي المعروضة بالفعل' }
  return { ok: true, field, value }
}

// A fare reaches riders only with a separate staff review of that exact fare text, so applying one needs its source.
export function fareEvidenceValid(evidence) {
  const text = String(evidence || '').trim()
  return text.length >= 10 && text.length <= 300
}
