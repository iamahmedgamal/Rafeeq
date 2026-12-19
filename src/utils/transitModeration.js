export const ROUTE_STATUSES = {
  unconfirmed: { label: 'راجع الجهة', tone: 'gold' },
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
  { id: 'stop_wrong_place', label: 'محطة أو موقف مكانه غلط' },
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
  // A stop in the wrong place is corrected in the stop's own record, not by writing a field on the line,
  // so the reviewer is told where the fix belongs instead of being told the report changes nothing.
  if (report.reason === 'stop_wrong_place') return { ok: false, reason: 'بلاغ عن مكان محطة أو موقف: بيتصلح في سجل المحطة نفسه، والنص اللي الراكب كتبه هو مكانها الصح.' }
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

// ---------- Promotion: the one path from a reviewed community route to what riders see ----------
// A submitted route lives in transitRoutes; the app reads transitData only. Promotion copies a
// verified route into transitData. These helpers are shared by the admin screen and the server so
// both agree on when promotion is allowed and on what counts as the same line.

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const DIACRITICS = /[\u0640\u064B-\u0652]/g

export const latinDigits = value => String(value ?? '').replace(/[٠-٩]/g, digit => String(ARABIC_DIGITS.indexOf(digit)))

// What identifies the line to a rider: its digits plus the ط marker the printed sheets use
// («8ط», «/8», «هيئة النقل العام 59»). Text around the number is not part of the identity.
export function lineNumberKey(value) {
  const match = latinDigits(value).replace(DIACRITICS, '').match(/(\d+)\s*(ط)?/)
  return match ? match[1] + (match[2] ? 'ط' : '') : ''
}

// Place names are compared after the usual spelling differences, never merged on resemblance alone.
export const placeKey = value => latinDigits(value).replace(DIACRITICS, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[–—−-]/g, ' ').replace(/\s+/g, ' ').trim()

// Endpoints from the ordered stops when the route has them, else from its printed corridor,
// else from the two endpoint fields.
export function routeEndpoints(route) {
  const stops = Array.isArray(route?.stops) ? route.stops.map(stop => String(stop).trim()).filter(Boolean) : []
  // The bundle prints corridors with arrows as well as dashes, so both split into endpoints.
  const corridor = String(route?.route || route?.description || '').split(/[–—−\-←→]/).map(part => part.trim()).filter(Boolean)
  const from = stops.length ? stops[0] : corridor.length ? corridor[0] : String(route?.origin || route?.from || '').trim()
  const to = stops.length ? stops[stops.length - 1] : corridor.length > 1 ? corridor[corridor.length - 1] : String(route?.destination || route?.to || '').trim()
  return { from: placeKey(from), to: placeKey(to) }
}

// Same number and same endpoints = the same line. A shared number with different endpoints is a
// different service and must be allowed through.
export function sameLineIdentity(a, b) {
  const left = lineNumberKey(a?.no), right = lineNumberKey(b?.no)
  if (!left || left !== right) return false
  const one = routeEndpoints(a), two = routeEndpoints(b)
  return !!one.from && !!one.to && one.from === two.from && one.to === two.to
}

// A stable fingerprint of the two endpoints, so the serverless function can check a candidate
// against the bundled data through a small generated index instead of importing the whole module.
// FNV-1a over the UTF-8 of "from>to"; the same function runs at build time and at request time.
export function endpointHash(route) {
  const { from, to } = routeEndpoints(route)
  if (!from || !to) return ''
  let hash = 0x811c9dc5
  for (const byte of new TextEncoder().encode(`${from}>${to}`)) {
    hash ^= byte
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

export const PROMOTABLE_STATUSES = ['verified', 'community_confirmed']

// Why the promote control is disabled, or '' when this route can be promoted.
export function promoteBlockedReason(status) {
  if (PROMOTABLE_STATUSES.includes(status)) return ''
  const label = ROUTE_STATUSES[status]?.label || status || 'غير معروفة'
  return `النشر متاح بعد التوثيق فقط. الحالة الحالية: ${label}`
}
