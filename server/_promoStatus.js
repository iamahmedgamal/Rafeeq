import { randomUUID } from 'node:crypto'
import { fromFsDoc, partialUpdateWrite } from './_firebaseAdmin.js'

export async function updatePromoStatus({ base, projectId, headers, staff, code, field, value, expectedFlags }) {
  if (typeof code !== 'string' || !/^[A-Z0-9_-]{4,32}$/.test(code) ||
    !['paused', 'revoked'].includes(field) || typeof value !== 'boolean') {
    return { status: 400, error: 'بيانات تعديل الكود غير صالحة' }
  }

  const read = await fetch(`${base}/promoCodes/${encodeURIComponent(code)}`, { headers })
  if (!read.ok) return { status: read.status === 404 ? 404 : 503, error: 'تعذر قراءة كود الخصم' }
  const raw = await read.json()
  const promo = fromFsDoc(raw)
  if(expectedFlags!==undefined&&(!expectedFlags||typeof expectedFlags.paused!=='boolean'||typeof expectedFlags.revoked!=='boolean'))return {status:400,error:'حالة مراجعة الكود غير صالحة'}
  if(expectedFlags&&(Boolean(promo.paused)!==expectedFlags.paused||Boolean(promo.revoked)!==expectedFlags.revoked))return {status:409,error:'حالة الكود اتغيّرت بعد عرضها. ألغِ المراجعة وحدّث القائمة.'}
  if(field==='paused'&&Boolean(promo.revoked))return {status:409,error:'الكود ملغي. راجع حالة الإلغاء قبل تعديل الإيقاف المؤقت.'}
  if (Boolean(promo[field]) === value) return { status: 200 }

  const path = `projects/${projectId}/databases/(default)/documents`
  const ts = new Date().toISOString()
  const writes = [
    partialUpdateWrite(`${path}/promoCodes/${code}`, { [field]: value, updatedAt: ts }, { updateTime: raw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: 'promo_toggle', detail: `${code}: ${field}=${value}`, by: staff.email, ts
    }, { exists: false })
  ]
  const result = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  return result.ok
    ? { status: 200 }
    : { status: 409, error: 'تعذر تعديل الكود. حدّث القائمة وجرّب تاني.' }
}
