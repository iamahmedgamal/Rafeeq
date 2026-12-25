import { randomInt } from 'node:crypto'
import { entitlementPolicy, ENTITLEMENT_DEFAULTS } from '../src/utils/entitlements.js'
import { computeSubscriptionStatus } from '../src/utils/proLogic.js'
import { applyCors } from '../server/_cors.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsDoc, toFsValue, verifyUserToken } from '../server/_firebaseAdmin.js'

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

export async function resolveFamilyProExpiry(base, headers, ownerUid, now) {
  if (!isSafeId(ownerUid)) return ''
  const response = await fetch(`${base}/subscriptions/${ownerUid}`, { headers })
  if (response.status === 404) return ''
  if (!response.ok) throw new Error('Subscription unavailable')
  const subscription = computeSubscriptionStatus(fromFsDoc(await response.json()), now)
  return subscription.isPro ? subscription.expiresAt : ''
}

async function loadPolicy(base, headers) {
  const response=await fetch(`${base}/settings/entitlements`, { headers })
  if(response.status===404)return ENTITLEMENT_DEFAULTS
  if(!response.ok)throw new Error('Entitlement policy unavailable')
  return entitlementPolicy(fromFsDoc(await response.json()))
}

// Frozen, not deleted: see the 410 in the handler.
const FAMILY_FROZEN = true

function randomInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join('')
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
  if (user.isAnonymous || !user.email || !user.emailVerified) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل عشان تنضم للأسرة', code: 'login_required' })

  if (!isSafeId(user.uid)) return res.status(400).json({error:'الحساب غير صالح.'})
  const { action } = req.body || {}
  if (!['accept_invite', 'create_family', 'create_invite', 'sync_pro'].includes(action)) {
    return res.status(400).json({ error: 'Unknown action' })
  }
  // 22 Dec 2026 (the owner's decision, relayed): the shared-family feature was cancelled and its four actions are
  // frozen - no new family, no new invite, no joining, and no re-syncing of Pro into a family document. Existing
  // families keep their read access and their Pro: revoking either is a money decision about people already using it,
  // and that one belongs to the owner alone. The code below stays, behind the flag, for the day it is re-decided.
  // A code, not prose: the client maps `code` to the reader's language (tests/serverErrorCodesOnly20261217).
  if (FAMILY_FROZEN) return res.status(410).json({ error: 'family_frozen', code: 'family_frozen' })

  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    const now = Date.now()
    const nowIso = new Date(now).toISOString()

    if (action === 'create_family') {
      const role = ROLE_LABELS[req.body?.role] ? req.body.role : 'parent'
      const inviteRole = ROLE_LABELS[req.body?.inviteRole] ? req.body.inviteRole : (role === 'husband' ? 'wife' : 'husband')
      const fid = `fam_${now}_${user.uid.slice(0, 6)}`
      const proExpiresAt = await resolveFamilyProExpiry(base, fsHeaders, user.uid, now)
      if (!proExpiresAt) return res.status(403).json({ error: 'إنشاء أسرة مشتركة يحتاج اشتراك Pro ساري.' })
      const famData = {
        ownerUid: user.uid,
        memberUids: [user.uid],
        members: { [user.uid]: { role, label: ROLE_LABELS[role] || role, joinedAt: nowIso } },
        proExpiresAt,
        proUpdatedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso
      }
      const code = randomInviteCode()
      const expiresAt = new Date(now + 24 * 3600 * 1000).toISOString()
      const wr = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            {
              currentDocument: { exists: false },
              update: { name: `projects/${sa.project_id}/databases/(default)/documents/families/${fid}`, fields: toFsDoc(famData) }
            },
            {
              currentDocument: { exists: false },
              update: { name: `projects/${sa.project_id}/databases/(default)/documents/familyInvites/${code}`, fields: toFsDoc({ familyId: fid, role: inviteRole, createdBy: user.uid, expiresAt, used: false, revoked: false, createdAt: nowIso }) }
            }
          ]
        })
      })
      if (!wr.ok) {
        // The upstream text can name a document path or a field, so it stays in the log: the client gets a sentence
        // it can read, and the operator gets the detail (review, 24 Dec 2026).
        const errTxt = await wr.text().catch(() => '')
        console.error('family_create_failed', wr.status, String(errTxt).replace(/[^\x20-\x7E\u0600-\u06FF]+/g, ' ').slice(0, 300))
        return res.status(500).json({ error: 'family_create_failed', code: 'family_create_failed' })
      }
      return res.status(200).json({ ok: true, familyId: fid, inviteCode: code, inviteExpiresAt: expiresAt, proExpiresAt, family: famData })
    }

    if (action === 'create_invite') {
      const familyId = String(req.body?.familyId || '').trim()
      if (!isSafeId(familyId)) return res.status(400).json({ error: 'معرف الأسرة غير صالح' })
      const famRes = await fetch(`${base}/families/${encodeURIComponent(familyId)}`, { headers: fsHeaders })
      if (!famRes.ok) return res.status(404).json({ error: 'الأسرة غير موجودة' })
      const fam = fromFsDoc(await famRes.json())
      const members = Array.isArray(fam.memberUids) ? fam.memberUids : []
      if (fam.ownerUid !== user.uid || !members.includes(user.uid)) return res.status(403).json({ error: 'لست عضواً في هذه الأسرة' })

      const role = ROLE_LABELS[req.body?.role] ? req.body.role : 'wife'
      const proExpiresAt = await resolveFamilyProExpiry(base, fsHeaders, fam.ownerUid, now)
      if (!proExpiresAt) return res.status(403).json({ error: 'دعوات الأسرة بتحتاج اشتراك Pro ساري.' })
      if (members.length >= (await loadPolicy(base, fsHeaders)).proMembers) return res.status(409).json({ error: 'الأسرة وصلت للحد الأقصى لعدد الأعضاء' })
      const code = randomInviteCode()
      const expiresAt = new Date(now + 24 * 3600 * 1000).toISOString()
      const auditId = `inv_${user.uid}_${now}`
      const wr = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            {
              currentDocument: { exists: false },
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/familyInvites/${code}`,
                fields: toFsDoc({ familyId, role, createdBy: user.uid, expiresAt, used: false, revoked: false, createdAt: nowIso })
              }
            },
            {
              currentDocument: { exists: false },
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/families/${familyId}/audit/${auditId}`,
                fields: toFsDoc({ action: 'invite_created', role, by: user.uid, ts: nowIso })
              }
            }
          ]
        })
      })
      if (!wr.ok) return res.status(500).json({ error: 'تعذر إنشاء كود الدعوة', code: 'family_invite_code_failed' })
      return res.status(200).json({ ok: true, code, expiresAt })
    }

    if (action === 'sync_pro') {
      const familyId = String(req.body?.familyId || '').trim()
      if (!isSafeId(familyId)) return res.status(400).json({ error: 'معرف الأسرة غير صالح' })
      const famRes = await fetch(`${base}/families/${encodeURIComponent(familyId)}`, { headers: fsHeaders })
      if (!famRes.ok) return res.status(404).json({ error: 'الأسرة غير موجودة' })
      const famDoc = await famRes.json()
      const fam = fromFsDoc(famDoc)
      const currentMembers = Array.isArray(fam.memberUids) ? fam.memberUids : []
      if (!currentMembers.includes(user.uid)) return res.status(403).json({ error: 'لست عضواً في هذه الأسرة' })
      const proExpiresAt = await resolveFamilyProExpiry(base, fsHeaders, fam.ownerUid, now)
      const proCommit = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/families/${familyId}`, { proExpiresAt, proUpdatedAt: nowIso }, { updateTime: famDoc.updateTime })
          ]
        })
      })
      // A refused commit is not a saved expiry: without this the family was told Pro was set and the
      // server still held the old value. This was the one place in api/ that answered 200 unchecked.
      if (!proCommit.ok) return res.status(409).json({ error: 'تعذر تحديث صلاحية الأسرة، حاول مرة أخرى' })
      return res.status(200).json({ ok: true, proExpiresAt })
    }

    // action === 'accept_invite'
    const nowForLimit = Date.now()
    const rlId = `family_${user.uid}`
    const code = cleanInviteCode(req.body?.code)
    if (code.length < 6 || code.length > 16) return res.status(400).json({ error: 'صيغة كود الدعوة غير صحيحة' })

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

    const check = validateInviteRecord(inv, now)
    if (!check.ok) return res.status(check.status).json({ error: check.error })
    if (!isSafeId(inv.familyId)) return res.status(400).json({ error: 'بيانات الدعوة غير مكتملة' })

    const famRes = await fetch(`${base}/families/${encodeURIComponent(inv.familyId)}`, { headers: fsHeaders })
    if (!famRes.ok) return res.status(404).json({ error: 'الأسرة المرتبطة بالدعوة غير موجودة' })
    const famDoc = await famRes.json()
    const fam = fromFsDoc(famDoc)

    const currentMembers = Array.isArray(fam.memberUids) ? fam.memberUids : []
    if (currentMembers.includes(user.uid)) {
      const proExpiresAt = await resolveFamilyProExpiry(base, fsHeaders, fam.ownerUid, now)
      return res.status(200).json({ ok: true, familyId: inv.familyId, alreadyMember: true, proExpiresAt })
    }

    const proExpiresAt = await resolveFamilyProExpiry(base, fsHeaders, fam.ownerUid, now)
    if (!proExpiresAt) return res.status(403).json({ error: 'اشتراك صاحب الأسرة محتاج تجديد قبل قبول الدعوة.' })
    if (currentMembers.length >= (await loadPolicy(base, fsHeaders)).proMembers) {
      return res.status(409).json({ error: 'الأسرة وصلت للحد الأقصى لعدد الأعضاء' })
    }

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
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/families/${inv.familyId}`, { memberUids: nextMemberUids, [`members.${user.uid}`]: nextMembers[user.uid], proExpiresAt, proUpdatedAt: nowIso, updatedAt: nowIso }, { updateTime: famDoc.updateTime }),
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
    return res.status(200).json({ ok: true, familyId: inv.familyId, role, proExpiresAt })
  } catch (e) {
    return serverError(res, e)
  }
}
