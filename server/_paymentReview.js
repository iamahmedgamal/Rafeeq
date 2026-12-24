import { cleanPaymentReference } from '../src/utils/receiptImage.js'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { proProfileWrite } from './_communityProfile.js'
import { storedNotification } from './_notificationTemplatesStore.js'
import { notificationDate } from '../src/utils/notificationTemplates.js'

// The method a transfer arrived on decides the currency it arrived in. One definition, because the payment screen
// and the renewal-grace path both judge the same record: a method/currency pair that disagrees is a record the
// owner has not reviewed, not a payment.
export const PAYMENT_METHOD_CURRENCY = Object.freeze({ 'InstaPay (EGP)': 'EGP', 'PayPal (USD)': 'USD' })
export const paymentCurrencyMatches = payment =>
  PAYMENT_METHOD_CURRENCY[payment?.method] === payment?.currency

const reviewable = new Set(['pending', 'processing', 'approved'])

export async function reviewPayment({ base, projectId, headers, staff, requestId, decision, confirmedTransfer, verifiedReference }) {
  if (!isSafeId(requestId) || !['activate', 'send_code', 'reject'].includes(decision)) {
    return { status: 400, error: 'بيانات مراجعة الدفع غير صالحة' }
  }
  const read = await fetch(`${base}/paymentRequests/${encodeURIComponent(requestId)}`, { headers })
  if (!read.ok) return { status: read.status === 404 ? 404 : 503, error: 'تعذر قراءة طلب الدفع' }
  const raw = await read.json()
  const payment = fromFsDoc(raw)
  const status = { activate: 'activated', send_code: 'code_sent', reject: 'rejected' }[decision]
  if (payment.status === status) return { status: 200, result: { ok: true, status } }
  if (payment.delivered || !(reviewable.has(payment.status || 'pending')||decision==='reject'&&payment.status==='needs_info')) {
    return { status: 409, error: 'تمت مراجعة هذا الطلب بالفعل' }
  }

  const delivered = decision !== 'reject'
  const { uid, days } = payment
  if (delivered && (!isSafeId(uid) || ![30, 90, 365].includes(days) || payment.isTest)) {
    return { status: 400, error: 'تعذر تفعيل طلب تجريبي أو طلب ببيانات باقة غير صالحة' }
  }

  const reference = cleanPaymentReference(verifiedReference)
  const submittedReference = cleanPaymentReference(payment.txRef)
  if (delivered && staff.role !== 'owner') return { status:403, error:'اعتماد التحويل وتفعيل الاشتراك محتاج المالك.' }
  // The reference the owner read from the receiving account is the only key: it is required, and a
  // receipt image is never used instead of it (the same receipt can be re-encoded into a new file).
  if (delivered && (confirmedTransfer !== true || !reference || submittedReference && reference !== submittedReference ||
    !paymentCurrencyMatches(payment) || !(Number(payment.amount) > 0))) {
    return { status:400, error:'راجع التحويل الفعلي والمبلغ والعملة، واكتب مرجع العملية المطابق قبل الاعتماد.' }
  }

  const now = Date.now()
  const nowIso = new Date(now).toISOString()
  const path = (collection, id) => `projects/${projectId}/databases/(default)/documents/${collection}/${id}`
  const patch = { status, delivered, handledBy: staff.email, handledAt: nowIso }
  const writes = []
  let referenceKey = ''
  let referenceRaw = null
  const alreadyUsed = async () => {
    if (!referenceKey) return null
    const readRef = await fetch(`${base}/confirmedPaymentReferences/${referenceKey}`, { headers })
    if (!readRef.ok) return null
    referenceRaw = await readRef.json()
    const used = fromFsDoc(referenceRaw)
    return used.requestId && used.requestId !== requestId ? used.requestId : null
  }
  if (delivered) {
    referenceKey = createHash('sha256').update(JSON.stringify([payment.method, reference])).digest('hex')
    const usedBy = await alreadyUsed()
    if (usedBy) return { status: 409, error: `المرجع ده اتعمد قبل كده في طلب تاني (${usedBy}). راجع الطلب ده قبل ما تفعّل.` }
    // A renewal grace already wrote this reference document for this same request (server/_renewalGrace.js). A second
    // exists:false write on it fails the whole commit with ALREADY_EXISTS, so a request that was granted a grace could
    // never be approved. When the document is this request's own, update it at the version just read instead.
    writes.push(partialUpdateWrite(path('confirmedPaymentReferences', referenceKey), { requestId, matchedAt:nowIso }, referenceRaw?.updateTime ? { updateTime: referenceRaw.updateTime } : { exists:false }))
    patch.transferVerifiedAt = nowIso
  }
  let expiresAt
  let clearedGrace
  if (decision === 'activate') {
    const readSub = await fetch(`${base}/subscriptions/${encodeURIComponent(uid)}`, { headers })
    if (!readSub.ok && readSub.status !== 404) {
      return { status: 503, error: 'تعذر قراءة الاشتراك الحالي' }
    }
    const rawSub = readSub.ok ? await readSub.json() : null
    const sub = rawSub ? fromFsDoc(rawSub) : {}
    const active = sub.tier === 'pro' && sub.status === 'active' && Date.parse(sub.expiresAt) > now
    expiresAt = new Date((active ? Date.parse(sub.expiresAt) : now) + days * 86400000).toISOString()
    writes.push(partialUpdateWrite(path('subscriptions', uid), {
      uid, email: payment.email || '', tier: 'pro', status: 'active', packageName: 'رفيق برو',
      startsAt: (active && sub.startsAt) || nowIso, expiresAt, updatedAt: nowIso
    }, rawSub ? { updateTime: rawSub.updateTime } : { exists: false }))
    // A whole profile when there is none: a two-field write created an empty member and the community screen then took
    // its "already exists" branch, so a receipt payer never got a name, points or badges (money path review, 24 Dec 2026).
    writes.push(await proProfileWrite({ base, headers, name: path('communityProfiles', uid), uid, isPro: true, proAppearanceUntil: expiresAt, now: nowIso }))
    // The copy comes from the panel when it has one, and from the repo otherwise.
    const notice = await storedNotification('payment_activated', { requestId, until: notificationDate(expiresAt.slice(0, 10)) })
    writes.push(partialUpdateWrite(path('messages', `payment_${requestId}`), {
      toUids:[uid], title:notice.title, body:notice.body, kind:'notification', targetTab:'profile',
      from:'payment', ts:nowIso
    }, { exists:false }))
    patch.subscriptionExpiresAt = expiresAt
  }

  if(decision==='reject'&&payment.renewalGraceUntil&&isSafeId(uid)){
    const response=await fetch(`${base}/subscriptions/${uid}`,{headers})
    if(!response.ok&&response.status!==404)return {status:503,error:'تعذر مراجعة مهلة التجديد.'}
    const current=response.ok?await response.json():null
    const sub=fromFsDoc(current||{})
    if(sub.graceRequestId===requestId&&sub.graceUntil===payment.renewalGraceUntil&&sub.graceForExpiry===sub.expiresAt){
      const paidActive=sub.tier==='pro'&&sub.status==='active'&&Date.parse(sub.expiresAt)>now
      writes.push(partialUpdateWrite(current.name,{graceUntil:'',graceRequestId:''},{updateTime:current.updateTime}))
      writes.push(await proProfileWrite({ base, headers, name: path('communityProfiles', uid), uid, isPro: paidActive, proAppearanceUntil: paidActive ? sub.expiresAt : '', now: nowIso }))
      clearedGrace={was:sub.graceUntil,expiresAt:sub.expiresAt}
    }
  }

  if (decision === 'send_code') {
    const code = `PRO-${randomBytes(10).toString('hex').toUpperCase()}`
    patch.sentCode = code
    writes.push(partialUpdateWrite(path('promoCodes', code), {
      code, reservedForUid: uid, packageName: 'رفيق برو', durationDays: days, maxUses: 1,
      usedCount: 0, active: true, createdBy: staff.email, createdAt: nowIso, startsAt: nowIso
    }, { exists: false }))
    const message = `تم تأكيد طلب الدفع (${requestId}). كود تفعيل رفيق Pro (${days} يوم): ${code}`
    const ticketNotice = partialUpdateWrite(path('tickets', `payment_${requestId}`), {
      uid, email: payment.email || '', name: payment.displayName || '',
      serviceId: 'admin_dm', serviceName: 'رسالة من إدارة رفيق', kind: 'رسالة من الإدارة',
      text: message, reply: message, lastReply: message, status: 'answered', lastBy: 'staff',
      unreadUser: true, ts: null, updatedAt: null, sentBy: staff.email
    }, { exists: false })
    // The ticket list is ordered by `ts` on the server now, and Firestore sorts a string after every timestamp: an
    // ISO string here would pin this ticket to the top of the list for good. Write the two fields the app writes with
    // serverTimestamp() as timestamps.
    ticketNotice.update.fields.ts = { timestampValue: nowIso }
    ticketNotice.update.fields.updatedAt = { timestampValue: nowIso }
    writes.push(ticketNotice)
  }

  writes.push(partialUpdateWrite(path('paymentRequests', requestId), patch, { updateTime: raw.updateTime }))
  writes.push(partialUpdateWrite(path('proAuditLogs', randomUUID()), {
    action: 'admin_review_payment', requestId, uid, by: staff.email,
    prevStatus: payment.status || 'pending', nextStatus: status, ts: nowIso
  }, { exists: false }))
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (!committed.ok) {
    // The commit can lose a race on the reference, and that is a different thing from a stale list.
    const usedBy = await alreadyUsed()
    if (usedBy) return { status: 409, error: `المرجع ده اتعمد قبل كده في طلب تاني (${usedBy}). راجع الطلب ده قبل ما تفعّل.` }
    return { status: 409, error: 'تعذر اعتماد القرار. حدّث القائمة وحاول مرة أخرى.' }
  }
  return { status: 200, uid, clearedGrace, result: { ok: true, status, expiresAt } }
}
