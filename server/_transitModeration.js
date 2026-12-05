import {sameTransitReviewBinding} from '../src/utils/transitReviewBinding.js'
import { randomUUID } from 'node:crypto'
import { ROUTE_STATUSES, REPORT_FIELD, proposalValue } from '../src/utils/transitModeration.js'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'

export async function moderateTransitRoute({ base, path, headers, routeId, status, staff, expected }) {
  if (!Object.hasOwn(ROUTE_STATUSES, status)) return { status: 400, error: 'حالة الخط غير صالحة' }
  const routeResponse = await fetch(`${base}/transitRoutes/${encodeURIComponent(routeId)}`, { headers })
  if (!routeResponse.ok) return { status: routeResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل الخط' }
  const raw = await routeResponse.json()
  if (!raw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة الخط الحالية' }
  const route = fromFsDoc(raw)
  if(!sameTransitReviewBinding(route,expected))return {status:409,error:'الخط أو الأجرة اتغيروا من آخر عرض. حدّث القائمة وراجع البيانات الجديدة قبل التأكيد.'}
  const author = route.createdBy || route.uid
  const award = !route.pointsAwarded && isSafeId(author) && (status === 'verified' || status === 'community_confirmed')
  if (status === route.status && !award) return { status: 200, rewardedPts: 0 }

  let rewardedPts = 0
  if (award) {
    const settingsResponse = await fetch(`${base}/settings/app`, { headers })
    if (!settingsResponse.ok && settingsResponse.status !== 404) return { status: 503, error: 'تعذر تحميل إعدادات النقاط' }
    const settings = settingsResponse.ok ? fromFsDoc(await settingsResponse.json()) : {}
    rewardedPts = Number(settings.communityPointsRules?.transitApprove ?? 10)
    if (!Number.isSafeInteger(rewardedPts) || rewardedPts < 0) return { status: 409, error: 'راجع قيمة مكافأة اعتماد الخط في إعدادات النقاط' }
  }

  const now = new Date().toISOString()
  const previous = Array.isArray(route.history) ? route.history : []
  const history = [...previous, { prevStatus: route.status || 'unconfirmed', nextStatus: status, at: now, by: staff.email }]
  const writes = [
    partialUpdateWrite(`${path}/transitRoutes/${routeId}`, {
      status, history, updatedAt: now, ...(award ? { pointsAwarded: true, rewardedPts } : {})
    }, { updateTime: raw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: 'transit_moderate', detail: `${routeId} → ${status} (+${rewardedPts})`, by: staff.email, ts: now
    }, { exists: false })
  ]
  if (rewardedPts > 0) {
    const profile = partialUpdateWrite(`${path}/communityProfiles/${author}`, { uid: author, updatedAt: now })
    profile.updateTransforms = [{ fieldPath: 'points', increment: { integerValue: String(rewardedPts) } }]
    const message = partialUpdateWrite(`${path}/messages/${randomUUID()}`, {
      title: `مكافأة مساهمة (+${rewardedPts} نقطة)`,
      body: `تم اعتماد خط المواصلات «${route.name || ''}» وإضافة النقاط لحسابك.`,
      kind: 'inbox', to: 'group', toUids: [author], targetTab: 'transit', from: 'transit_reward'
    }, { exists: false })
    message.updateTransforms = [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }]
    writes.push(profile, message)
  }
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200, rewardedPts }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION') {
    return { status: 409, error: 'الخط اتغيّر أثناء المراجعة. حدّث القائمة وجرّب تاني.' }
  }
  return { status: 503, error: 'تعذر حفظ قرار المراجعة. جرّب تاني بعد ما تتأكد من الاتصال.' }
}

// A fare is shown to riders only when staff recorded a SEPARATE fare review (date + evidence),
// whatever the route status is. The reviewed fare text is stored with it, so a later edit of
// the fare text cannot inherit an old review.
export async function reviewTransitFare({ base, path, headers, routeId, evidence, clear, staff, expected }) {
  const text = String(evidence || '').trim()
  if (!clear && (text.length < 10 || text.length > 300)) return { status: 400, error: 'اكتب مصدر مراجعة الأجرة (10 إلى 300 حرف)' }
  const routeResponse = await fetch(`${base}/transitRoutes/${encodeURIComponent(routeId)}`, { headers })
  if (!routeResponse.ok) return { status: routeResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل الخط' }
  const raw = await routeResponse.json()
  if (!raw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة الخط الحالية' }
  const route = fromFsDoc(raw)
  if(!sameTransitReviewBinding(route,expected))return {status:409,error:'الخط أو الأجرة اتغيروا من آخر عرض. حدّث القائمة وراجع البيانات الجديدة قبل التأكيد.'}
  if (!clear && !String(route.fare || '').trim()) return { status: 409, error: 'مفيش أجرة مكتوبة على الخط ده' }
  const now = new Date().toISOString()
  const fareReview = clear ? null : { fare: String(route.fare).trim(), evidence: text, verifiedAt: now, by: staff.email }
  const writes = [
    partialUpdateWrite(`${path}/transitRoutes/${routeId}`, { fareReview, updatedAt: now }, { updateTime: raw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: clear ? 'transit_fare_unreview' : 'transit_fare_review', detail: `${routeId} fare=${route.fare || ''}`, by: staff.email, ts: now
    }, { exists: false })
  ]
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200 }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION') return { status: 409, error: 'الخط اتغيّر أثناء المراجعة. حدّث القائمة وجرّب تاني.' }
  return { status: 503, error: 'تعذر حفظ مراجعة الأجرة.' }
}

// Applying a reviewed community correction is the only path from a report to what riders see.
// A fare change is committed together with its own staff review, so the new fare never shows unreviewed.
export async function applyTransitReport({ base, path, headers, routeId, reportId, evidence, staff, expected }) {
  if (!isSafeId(routeId) || !isSafeId(reportId)) return { status: 400, error: 'معرّف الخط أو البلاغ غير صالح' }
  const reportResponse = await fetch(`${base}/transitReports/${encodeURIComponent(reportId)}`, { headers })
  if (!reportResponse.ok) return { status: reportResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل البلاغ' }
  const reportRaw = await reportResponse.json()
  if (!reportRaw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة البلاغ الحالية' }
  const report = fromFsDoc(reportRaw)
  if (String(report.routeId || '') !== routeId) return { status: 409, error: 'البلاغ مش تابع للخط ده' }
  if ((report.status || 'open') !== 'open') return { status: 409, error: 'البلاغ اتقفل قبل كده' }
  const field = REPORT_FIELD[report.reason]
  const value = field ? proposalValue(report.reason, report.proposed) : null
  if (!field || value === null) return { status: 409, error: 'مفيش تصحيح صالح في البلاغ ده' }
  const text = String(evidence || '').trim()
  if (field === 'fare' && (text.length < 10 || text.length > 300)) return { status: 400, error: 'اكتب مصدر مراجعة الأجرة (10 إلى 300 حرف)' }
  const routeResponse = await fetch(`${base}/transitRoutes/${encodeURIComponent(routeId)}`, { headers })
  if (!routeResponse.ok) return { status: routeResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل الخط' }
  const raw = await routeResponse.json()
  if (!raw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة الخط الحالية' }
  const route = fromFsDoc(raw)
  if (!sameTransitReviewBinding(route, expected)) return { status: 409, error: 'الخط أو الأجرة اتغيروا من آخر عرض. حدّث القائمة وراجع البيانات الجديدة قبل التأكيد.' }
  const now = new Date().toISOString()
  const patch = { [field]: value, updatedAt: now }
  if (field === 'fare') {
    patch.fareReview = { fare: String(value).trim(), evidence: text, verifiedAt: now, by: staff.email }
    // A reviewed fare opens a new route version: votes and reports cast on the old version stay on it,
    // and riders can report the fare that is now displayed.
    patch.version = (Number(route.version) || 1) + 1
  }
  const writes = [
    partialUpdateWrite(`${path}/transitRoutes/${routeId}`, patch, { updateTime: raw.updateTime }),
    partialUpdateWrite(`${path}/transitReports/${reportId}`, {
      status: 'applied',
      resolution: { by: staff.email, at: now, field, value, evidence: field === 'fare' ? text : '' },
      updatedAt: now
    }, { updateTime: reportRaw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: 'transit_report_apply', detail: `${routeId}${patch.version ? ` v${patch.version}` : ''} ${field}=${JSON.stringify(value)} via ${reportId}`, by: staff.email, ts: now
    }, { exists: false })
  ]
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200, field, value }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION') return { status: 409, error: 'الخط أو البلاغ اتغيروا أثناء المراجعة. حدّث القائمة وجرّب تاني.' }
  return { status: 503, error: 'تعذر حفظ قرار البلاغ. جرّب تاني بعد ما تتأكد من الاتصال.' }
}

// Rejecting a report never touches the route: the displayed data stays exactly as it was.
export async function dismissTransitReport({ base, path, headers, reportId, note, staff }) {
  if (!isSafeId(reportId)) return { status: 400, error: 'معرّف البلاغ غير صالح' }
  const reportResponse = await fetch(`${base}/transitReports/${encodeURIComponent(reportId)}`, { headers })
  if (!reportResponse.ok) return { status: reportResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل البلاغ' }
  const reportRaw = await reportResponse.json()
  if (!reportRaw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة البلاغ الحالية' }
  const report = fromFsDoc(reportRaw)
  if ((report.status || 'open') !== 'open') return { status: 409, error: 'البلاغ اتقفل قبل كده' }
  const now = new Date().toISOString()
  const writes = [
    partialUpdateWrite(`${path}/transitReports/${reportId}`, {
      status: 'dismissed',
      resolution: { by: staff.email, at: now, note: String(note || '').trim().slice(0, 300) },
      updatedAt: now
    }, { updateTime: reportRaw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: 'transit_report_dismiss', detail: `${report.routeId || ''} ${reportId}`, by: staff.email, ts: now
    }, { exists: false })
  ]
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200 }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION') return { status: 409, error: 'البلاغ اتغيّر أثناء المراجعة. حدّث القائمة وجرّب تاني.' }
  return { status: 503, error: 'تعذر حفظ قرار البلاغ.' }
}
