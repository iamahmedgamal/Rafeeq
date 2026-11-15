import { fromFsDoc, getGoogleAccessToken, getServiceAccount, toFsValue, verifyUserToken } from './_firebaseAdmin.js'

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

export function validateInviteRecord(inv, nowMs = Date.now()) {
  if (!inv) return { ok: false, status: 404, error: 'كود الدعوة غير موجود' }
  if (inv.revoked) return { ok: false, status: 400, error: 'تم إلغاء كود الدعوة' }
  if (inv.used) return { ok: false, status: 409, error: 'تم استخدام كود الدعوة بالفعل' }
  if (inv.expiresAt && new Date(inv.expiresAt).getTime() <= nowMs) {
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

  const { action } = req.body || {}
  if (action !== 'accept_invite') return res.status(400).json({ error: 'Unknown action' })

  const code = cleanInviteCode(req.body?.code)
  if (code.length < 6 || code.length > 16) return res.status(400).json({ error: 'صيغة كود الدعوة غير صحيحة' })

  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    const invRes = await fetch(`${base}/familyInvites/${encodeURIComponent(code)}`, { headers: fsHeaders })
    if (!invRes.ok) return res.status(404).json({ error: 'كود الدعوة غير موجود' })
    const invDoc = await invRes.json()
    const inv = fromFsDoc(invDoc)

    const now = Date.now()
    const check = validateInviteRecord(inv, now)
    if (!check.ok) return res.status(check.status).json({ error: check.error })

    const famRes = await fetch(`${base}/families/${encodeURIComponent(inv.familyId)}`, { headers: fsHeaders })
    if (!famRes.ok) return res.status(404).json({ error: 'الأسرة المرتبطة بالدعوة غير موجودة' })
    const famDoc = await famRes.json()
    const fam = fromFsDoc(famDoc)

    const currentMembers = Array.isArray(fam.memberUids) ? fam.memberUids : []
    if (currentMembers.includes(user.uid)) {
      return res.status(200).json({ ok: true, familyId: inv.familyId, alreadyMember: true })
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
        {
          currentDocument: { updateTime: invDoc.updateTime },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/familyInvites/${code}`,
            fields: {
              ...Object.fromEntries(Object.entries(inv).map(([k, v]) => [k, toFsValue(v)])),
              used: toFsValue(true),
              usedBy: toFsValue(user.uid),
              usedAt: toFsValue(nowIso)
            }
          }
        },
        {
          currentDocument: { updateTime: famDoc.updateTime },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/families/${inv.familyId}`,
            fields: {
              ...Object.fromEntries(Object.entries(fam).map(([k, v]) => [k, toFsValue(v)])),
              memberUids: toFsValue(nextMemberUids),
              members: toFsValue(nextMembers),
              updatedAt: toFsValue(nowIso)
            }
          }
        },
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
    return res.status(500).json({ error: e.message || 'Server error' })
  }
}
