import {sameTransitReviewBinding} from '../src/utils/transitReviewBinding.js'
import { randomUUID } from 'node:crypto'
import { ROUTE_STATUSES, REPORT_FIELD, proposalValue, fareReviewed, lineNumberKey, endpointHash, promoteBlockedReason, sameLineIdentity } from '../src/utils/transitModeration.js'
// The bundled lines, reduced at build time to [id, line number key, endpoint hash] so this function
// never imports src/data/transit.js. Regenerate with: node scripts/buildTransitBundleIndex.mjs
import { TRANSIT_BUNDLE_INDEX } from './transitBundleIndex.js'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { storedNotification } from './_notificationTemplatesStore.js'
import { memberPointsLedgerId, memberPointsLedgerWrite } from './_pointsLedger.js'
import { cairoPeriod } from './_rewards.js'
// The balance and the monthly row are moved with the profile, the way a suggestion award moves all three.
const increment=(name,values)=>({update:{name,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:Object.entries(values).map(([fieldPath,value])=>({fieldPath,increment:{integerValue:String(value)}}))})

export async function moderateTransitRoute({ base, path, headers, routeId, status, staff, expected }) {
  if (!Object.hasOwn(ROUTE_STATUSES, status)) return { status: 400, error: 'حالة الخط غير صالحة' }
  const routeResponse = await fetch(`${base}/transitRoutes/${encodeURIComponent(routeId)}`, { headers })
  if (!routeResponse.ok) return { status: routeResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل الخط' }
  const raw = await routeResponse.json()
  if (!raw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة الخط الحالية' }
  const route = fromFsDoc(raw)
  if(!sameTransitReviewBinding(route,expected))return {status:409,error:'الخط أو الأجرة اتغيروا من آخر عرض. حدّث القائمة وراجع البيانات الجديدة قبل التأكيد.'}
  const author = route.createdBy || route.uid
  // The same rule as a suggestion: a reviewer cannot approve a route they raised and take the reward for it
  // (independent review, P1).
  if (isSafeId(author) && staff?.uid && String(author) === String(staff.uid)) return { status: 403, error: 'مينفعش تعتمد خط رفعته بنفسك. حد تاني يراجعه.' }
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
  // One award moves the profile the app shows, the balance the store spends from and the month row the leaderboard
  // reads - the same three a suggestion award moves. Only the profile moved before, so the points showed on the member
  // and could not be spent (independent review, P1).
  const ledgerId = rewardedPts > 0 ? memberPointsLedgerId({ uid: author, category: 'transit', refId: routeId }) : ''
  const previous = Array.isArray(route.history) ? route.history : []
  const history = [...previous, { prevStatus: route.status || 'unconfirmed', nextStatus: status, at: now, by: staff.email }]
  const writes = [
    partialUpdateWrite(`${path}/transitRoutes/${routeId}`, {
      status, history, updatedAt: now, ...(award ? { pointsAwarded: true, rewardedPts, ...(ledgerId ? { pointsLedgerId: ledgerId } : {}) } : {})
    }, { updateTime: raw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: 'transit_moderate', detail: `${routeId} → ${status} (+${rewardedPts})`, by: staff.email, ts: now
    }, { exists: false })
  ]
  if (rewardedPts > 0) {
    const ledger = memberPointsLedgerWrite({
      root: path, id: ledgerId, uid: author, delta: rewardedPts, category: 'transit',
      reason: `اعتماد خط: ${route.name || routeId}`, refId: routeId, actor: staff.email || 'system', at: now
    })
    if (!ledger) return { status: 500, error: 'تعذر بناء قيد النقاط' }
    writes.push(ledger)
    writes.push(increment(`${path}/pointsBalances/${author}`, { balance: rewardedPts, reputationXp: rewardedPts }))
    writes.push(increment(`${path}/pointsMonths/${cairoPeriod(new Date(now)).slice(0, 7)}/members/${author}`, { reputationXp: rewardedPts }))
    const profile = partialUpdateWrite(`${path}/communityProfiles/${author}`, { uid: author, updatedAt: now })
    profile.updateTransforms = [{ fieldPath: 'points', increment: { integerValue: String(rewardedPts) } }]
    const reward = await storedNotification('transit_reward', { points: rewardedPts, route: route.name || '' })
    const message = partialUpdateWrite(`${path}/messages/${randomUUID()}`, {
      title: reward.title,
      body: reward.body,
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

// ---------- Promotion ----------
// The only path from a reviewed community route to what riders see. It copies the route into
// transitData — the one collection the app reads — and records on the row who promoted it, when,
// and which transitRoutes record it came from, so a bad promotion can be traced and undone.
// It never writes the route, the profile or the points: a reward already given for verification
// stays given, whatever later happens to the promoted copy.

const promotedRowId = routeId => `promo_${routeId}`

async function findTransitDuplicates({ base, headers, candidate }) {
  const numbers = [...new Set([String(candidate.no || '').trim(), lineNumberKey(candidate.no)].filter(Boolean))]
  const found = []
  for (const value of numbers) {
    const response = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'transitData' }],
          where: { fieldFilter: { field: { fieldPath: 'no' }, op: 'EQUAL', value: { stringValue: value } } },
          limit: 50
        }
      })
    })
    if (!response.ok) return { status: 503, error: 'تعذر التحقق من البيانات المعروضة الحالية' }
    const batch = await response.json().catch(() => [])
    for (const item of Array.isArray(batch) ? batch : []) {
      if (!item?.document) continue
      const row = { id: String(item.document.name || '').split('/').pop(), ...fromFsDoc(item.document) }
      if (sameLineIdentity(row, candidate) && !found.some(seen => seen.id === row.id)) found.push(row)
    }
  }
  return { rows: found }
}

// The bundled data ships with the app. A promoted line that matches a bundled line would show the
// same line twice, so it is refused and the message names the bundled row it collided with.
// Only a line with the same number AND the same two endpoints matches; a shared number with a
// different corridor is a different service and stays allowed.
export function findBundledDuplicate(candidate) {
  const key = lineNumberKey(candidate?.no)
  const hash = endpointHash(candidate)
  if (!key || !hash) return ''
  const hit = TRANSIT_BUNDLE_INDEX.find(([, bundledKey, bundledHash]) => bundledKey === key && bundledHash === hash)
  return hit ? hit[0] : ''
}

export async function promoteTransitRoute({ base, path, headers, routeId, staff, expected, now = new Date().toISOString() }) {
  if (!isSafeId(routeId)) return { status: 400, error: 'معرّف الخط غير صالح' }
  const routeResponse = await fetch(`${base}/transitRoutes/${encodeURIComponent(routeId)}`, { headers })
  if (!routeResponse.ok) return { status: routeResponse.status === 404 ? 404 : 503, error: 'تعذر تحميل الخط' }
  const raw = await routeResponse.json()
  if (!raw.updateTime) return { status: 503, error: 'تعذر التحقق من نسخة الخط الحالية' }
  const route = fromFsDoc(raw)
  if (!sameTransitReviewBinding(route, expected)) return { status: 409, error: 'الخط أو الأجرة اتغيروا من آخر عرض. حدّث القائمة وراجع البيانات الجديدة قبل التأكيد.' }
  const blocked = promoteBlockedReason(route.status)
  if (blocked) return { status: 409, error: blocked, code: 'not_verified' }

  const rowId = promotedRowId(routeId)
  const existingRow = await fetch(`${base}/transitData/${encodeURIComponent(rowId)}`, { headers })
  if (existingRow.ok) return { status: 409, error: `الخط اتنشر قبل كده كسجل ${rowId}.`, code: 'already_promoted', existing: rowId }

  const stops = Array.isArray(route.stops) ? route.stops.map(stop => String(stop).trim()).filter(Boolean) : []
  const no = String(route.lineNo || route.name || '').trim()
  const corridor = stops.length ? stops.join(' – ') : [route.origin, route.destination].map(part => String(part || '').trim()).filter(Boolean).join(' – ')
  if (!no || !corridor) return { status: 409, error: 'الخط ناقص رقم أو مسار، فمش هينشر كسجل معروض.' }

  const candidate = { no, route: corridor, stops }
  const duplicates = await findTransitDuplicates({ base, headers, candidate })
  if (duplicates.error) return { status: duplicates.status, error: duplicates.error }
  if (duplicates.rows.length) {
    return {
      status: 409,
      error: `الخط موجود بالفعل في البيانات المعروضة (${duplicates.rows[0].id}). مش هيتعمل سجل تاني.`,
      code: 'duplicate_line',
      existing: duplicates.rows[0].id,
      existingSource: 'transitData'
    }
  }

  const bundled = findBundledDuplicate(candidate)
  if (bundled) {
    return {
      status: 409,
      error: `الخط موجود بالفعل في البيانات المدمجة اللي بتيجي مع التطبيق (${bundled}). مش هينشر كسجل تاني.`,
      code: 'duplicate_line',
      existing: bundled,
      existingSource: 'bundle'
    }
  }

  const fields = {
    type: 'bus',
    no,
    route: corridor,
    from: String(route.origin || stops[0] || '').trim(),
    to: String(route.destination || stops[stops.length - 1] || '').trim(),
    unconfirmed: true,
    note: 'اتعتمد من فريق رفيق من مساهمة مجتمعية، مش من وثيقة حكومية. التشغيل الحالي مش مؤكد.',
    reviewedAt: now.slice(0, 10),
    promotedFrom: { collection: 'transitRoutes', id: routeId, status: route.status, by: staff.email, at: now }
  }
  if (stops.length) fields.stops = stops
  if (route.provider) fields.provider = String(route.provider)
  if (route.serviceClass) fields.serviceClass = String(route.serviceClass)
  if (fareReviewed(route)) {
    fields.fare = String(route.fare).trim()
    fields.fareReview = { fare: String(route.fare).trim(), evidence: String(route.fareReview.evidence), verifiedAt: String(route.fareReview.verifiedAt), by: String(route.fareReview.by || '') }
  }

  const writes = [
    partialUpdateWrite(`${path}/transitData/${rowId}`, fields, { exists: false }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: 'transit_promote',
      detail: `${routeId} → transitData/${rowId} (${route.status}, by ${staff.email})`,
      by: staff.email,
      ts: now
    }, { exists: false })
  ]
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200, rowId, promoted: true }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION' || failure?.error?.status === 'ALREADY_EXISTS') {
    return { status: 409, error: 'الخط اتغيّر أو اتنشر في نفس اللحظة. حدّث القائمة وجرّب تاني.', code: 'conflict' }
  }
  return { status: 503, error: 'تعذر نشر الخط في البيانات المعروضة. جرّب تاني.' }
}
