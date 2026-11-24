import {sameTransitReviewBinding} from '../src/utils/transitReviewBinding.js'
import { randomUUID } from 'node:crypto'
import { ROUTE_STATUSES } from '../src/utils/transitModeration.js'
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
