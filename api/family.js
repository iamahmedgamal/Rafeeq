import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsValue, verifyUserToken } from './_firebaseAdmin.js'

const ROLE_LABELS = {
  husband: 'الزوج',
  wife: 'الزوجة',
  parent: 'ولي أمر',
  grandparent: 'جد / جدة',
  caregiver: 'مقدم رعاية'
}

export function cleanInviteCode(code) {
  return String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export const INVITE_WINDOW_MS = 15 * 60 * 1000
export const INVITE_MAX_ATTEMPTS = 8
export const MAX_FAMILY_MEMBERS = 12

// Anti-guessing: at most INVITE_MAX_ATTEMPTS invite attempts per user per 15 minutes
export function evaluateInviteAttemptLimit(record, nowMs = Date.now()) {
  const windowStart = Number(record?.windowStart || 0)
  const inWindow = !!record && nowMs - windowStart < INVITE_WINDOW_MS
  const count = inWindow ? Number(record.count || 0) : 0
  if (count >= INVITE_MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((INVITE_WINDOW_MS - (nowMs - windowStart)) / 1000) }
  }
  return { allowed: true, nextWindowStart: inWindow ? windowStart : nowMs, nextCount: count + 1 }
}

export function validateInviteRecord(inv, nowMs = Date.now()) {
  if (!inv) return { ok: false, status: 404, error: 'كود الدعوة غير موجود' }
  if (inv.revoked) return { ok: false, status: 400, error: 'تم إلغاء كود الدعوة' }
  if (inv.used) return { ok: false, status: 409, error: 'تم استخدام كود الدعوة بالفعل' }
  // An invite with no (or unreadable) expiry is treated as expired, never as "valid forever"
  const expMs = inv.expiresAt ? new Date(inv.expiresAt).getTime() : NaN
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return { ok: false, status: 410, error: 'انتهت صلاحية كود الدعوة' }
  }
  if (!inv.familyId) return { ok: false, status: 400, error: 'بيانات الدعوة غير مكتملة' }
  return { ok: true }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
  if (user.isAnonymous || !user.email) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل عشان تنضم للأسرة', code: 'login_required' })

  const { action } = req.body || {}
  if (action !== 'accept_invite') return res.status(400).json({ error: 'Unknown action' })

  const nowForLimit = Date.now()
  const rlId = `family_${user.uid}`
  const code = cleanInviteCode(req.body?.code)
  if (code.length < 6 || code.length > 16) return res.status(400).json({ error: 'صيغة كود الدعوة غير صحيحة' })

  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    const rlRes = await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}`, { headers: fsHeaders })
    const rlRaw = rlRes.ok ? await rlRes.json() : null
    const rlRecord = rlRaw ? fromFsDoc(rlRaw) : null
    const rl = evaluateInviteAttemptLimit(rlRecord, nowForLimit)
    if (!rl.allowed) {
      return res.status(429).json({ error: 'محاولات كتير لكود الدعوة. استنى شوية وجرّب تاني.', retryAfterSec: rl.retryAfterSec })
    }
    const rlCommit = await fetch(`${base}:commit`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        writes: [{
          currentDocument: rlRaw?.updateTime ? { updateTime: rlRaw.updateTime } : { exists: false },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${rlId}`,
            fields: {
              uid: toFsValue(user.uid),
              windowStart: toFsValue(rl.nextWindowStart),
              count: toFsValue(rl.nextCount),
              updatedAt: toFsValue(new Date(nowForLimit).toISOString())
            }
          }
        }]
      })
    })
    if (!rlCommit.ok) {
      return res.status(429).json({ error: 'محاولات متزامنة سريعة، انتظر لحظة وجرّب تاني.' })
    }

    const invRes = await fetch(`${base}/familyInvites/${encodeURIComponent(code)}`, { headers: fsHeaders })
    if (!invRes.ok) return res.status(404).json({ error: 'كود الدعوة غير موجود' })
    const invDoc = await invRes.json()
    const inv = fromFsDoc(invDoc)

    const now = Date.now()
    const check = validateInviteRecord(inv, now)
    if (!check.ok) return res.status(check.status).json({ error: check.error })
    if (!isSafeId(inv.familyId)) return res.status(400).json({ error: 'بيانات الدعوة غير مكتملة' })

    const famRes = await fetch(`${base}/families/${encodeURIComponent(inv.familyId)}`, { headers: fsHeaders })
    if (!famRes.ok) return res.status(404).json({ error: 'الأسرة المرتبطة بالدعوة غير موجودة' })
    const famDoc = await famRes.json()
    const fam = fromFsDoc(famDoc)

    const currentMembers = Array.isArray(fam.memberUids) ? fam.memberUids : []
    if (currentMembers.includes(user.uid)) {
      return res.status(200).json({ ok: true, familyId: inv.familyId, alreadyMember: true })
    }

    if (currentMembers.length >= MAX_FAMILY_MEMBERS) {
      return res.status(409).json({ error: 'الأسرة وصلت للحد الأقصى لعدد الأعضاء' })
    }

    const nowIso = new Date(now).toISOString()
    const role = ROLE_LABELS[inv.role] ? inv.role : 'caregiver'
    const nextMemberUids = [...currentMembers, user.uid]
    const nextMembers = {
      ...(fam.members || {}),
      [user.uid]: {
        role,
        label: ROLE_LABELS[role] || role,
        joinedAt: nowIso
      }
    }

    const auditId = `join_${user.uid}_${now}`
    const commitBody = {
      writes: [
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/familyInvites/${code}`, { used: true, usedBy: user.uid, usedAt: nowIso }, { updateTime: invDoc.updateTime }),
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/families/${inv.familyId}`, { memberUids: nextMemberUids, [`members.${user.uid}`]: nextMembers[user.uid], updatedAt: nowIso }, { updateTime: famDoc.updateTime }),
        {
          currentDocument: { exists: false },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/families/${inv.familyId}/audit/${auditId}`,
            fields: {
              action: toFsValue('member_joined'),
              role: toFsValue(role),
              by: toFsValue(user.uid),
              inviteCode: toFsValue(code),
              ts: toFsValue(nowIso)
            }
          }
        }
      ]
    }

    const commitRes = await fetch(`${base}:commit`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify(commitBody)
    })
    if (!commitRes.ok) {
      return res.status(409).json({ error: 'تعذر قبول الدعوة (ربما تم استخدامها للتو)، حاول مرة أخرى' })
    }
    return res.status(200).json({ ok: true, familyId: inv.familyId, role })
  } catch (e) {
    return serverError(res, e)
  }
}
