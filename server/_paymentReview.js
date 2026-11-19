import { randomBytes, randomUUID } from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'

const reviewable = new Set(['pending', 'processing', 'approved'])

export async function reviewPayment({ base, projectId, headers, staff, requestId, decision }) {
  if (!isSafeId(requestId) || !['activate', 'send_code', 'reject'].includes(decision)) {
    return { status: 400, error: 'بيانات مراجعة الدفع غير صالحة' }
  }
  const read = await fetch(`${base}/paymentRequests/${encodeURIComponent(requestId)}`, { headers })
  if (!read.ok) return { status: read.status === 404 ? 404 : 503, error: 'تعذر قراءة طلب الدفع' }
  const raw = await read.json()
  const payment = fromFsDoc(raw)
  const status = { activate: 'activated', send_code: 'code_sent', reject: 'rejected' }[decision]
  if (payment.status === status) return { status: 200, result: { ok: true, status } }
  if (payment.delivered || !reviewable.has(payment.status || 'pending')) {
    return { status: 409, error: 'تمت مراجعة هذا الطلب بالفعل' }
  }

  const delivered = decision !== 'reject'
  const { uid, days } = payment
  if (delivered && (!isSafeId(uid) || ![30, 90, 365].includes(days) || payment.isTest)) {
    return { status: 400, error: 'تعذر تفعيل طلب تجريبي أو طلب ببيانات باقة غير صالحة' }
  }

  const now = Date.now()
  const nowIso = new Date(now).toISOString()
  const path = (collection, id) => `projects/${projectId}/databases/(default)/documents/${collection}/${id}`
  const patch = { status, delivered, handledBy: staff.email, handledAt: nowIso }
  const writes = []
  let expiresAt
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
    writes.push(partialUpdateWrite(path('communityProfiles', uid), { isPro: true, updatedAt: nowIso }))
  }

  if (decision === 'send_code') {
    const code = `PRO-${randomBytes(10).toString('hex').toUpperCase()}`
    patch.sentCode = code
    writes.push(partialUpdateWrite(path('promoCodes', code), {
      code, reservedForUid: uid, packageName: 'رفيق برو', durationDays: days, maxUses: 1,
      usedCount: 0, active: true, createdBy: staff.email, createdAt: nowIso, startsAt: nowIso
    }, { exists: false }))
    const message = `تم تأكيد طلب الدفع (${requestId}). كود تفعيل رفيق برو (${days} يوم): ${code}`
    writes.push(partialUpdateWrite(path('tickets', `payment_${requestId}`), {
      uid, email: payment.email || '', name: payment.displayName || '',
      serviceId: 'admin_dm', serviceName: 'رسالة من إدارة رفيق', kind: 'رسالة من الإدارة',
      text: message, reply: message, lastReply: message, status: 'answered', lastBy: 'staff',
      unreadUser: true, ts: nowIso, updatedAt: nowIso, sentBy: staff.email
    }, { exists: false }))
  }

  writes.push(partialUpdateWrite(path('paymentRequests', requestId), patch, { updateTime: raw.updateTime }))
  writes.push(partialUpdateWrite(path('proAuditLogs', randomUUID()), {
    action: 'admin_review_payment', requestId, uid, by: staff.email,
    prevStatus: payment.status || 'pending', nextStatus: status, ts: nowIso
  }, { exists: false }))
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (!committed.ok) return { status: 409, error: 'تعذر اعتماد القرار. حدّث القائمة وحاول مرة أخرى.' }
  return { status: 200, uid, result: { ok: true, status, expiresAt } }
}
