import crypto from 'node:crypto'
import { fromFsDoc, toFsDoc } from './_firebaseAdmin.js'
import { planReferralBonus, referralBonusWrites, referralLedgerId } from './_referralBonus.js'

// A referral that recorded the invitation but left no ledger row behind is not a policy question: the rule that
// pays the inviter is already in the claim code, so paying it here is running the same rule over the rows that
// missed it. The screen shows the amount and the inviter's balance before and after, then commits that exact
// number: `expectedPoints` must still match the balance the preview saw, so a second admin cannot move points
// between the preview and the press.
const MAX_ROWS = 200
const SAFE_UID = /^[A-Za-z0-9_-]{6,120}$/

function existingLedgerIds(entries, root) {
  const ids = new Set()
  for (const entry of entries) {
    const name = entry?.document?.name || entry?.found?.name || ''
    if (!name) continue
    const id = name.slice(name.lastIndexOf('/') + 1)
    if (id) ids.add(id)
  }
  return ids
}

export async function referralBackfill({
  base,
  headers,
  projectId,
  actor,
  uid,
  mode = 'preview',
  expectedPoints,
  rate,
  nowIso,
  fetcher = fetch
}) {
  if (!actor?.ok) return { status: 403, body: { error: 'Forbidden' } }
  if (!SAFE_UID.test(String(uid || ''))) return { status: 400, body: { error: 'uid غير صالح' } }
  if (mode !== 'preview' && mode !== 'commit') return { status: 400, body: { error: 'mode غير صالح' } }
  const root = `projects/${projectId}/databases/(default)/documents`

  // The invitations this account made. Only inviteeUid is read: the amount comes from the settings, never from the row.
  const query = {
    structuredQuery: {
      from: [{ collectionId: 'referrals' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'inviterUid' },
          op: 'EQUAL',
          value: { stringValue: String(uid) }
        }
      },
      select: { fields: [{ fieldPath: 'inviteeUid' }] },
      limit: MAX_ROWS
    }
  }
  const qRes = await fetcher(`${base}:runQuery`, { method: 'POST', headers, body: JSON.stringify(query) })
  if (!qRes.ok) return { status: 502, body: { error: 'تعذر قراءة سجل الدعوات' } }
  const qBody = await qRes.json()
  const referrals = (Array.isArray(qBody) ? qBody : [])
    .filter(entry => entry?.document)
    .map(entry => ({ inviterUid: uid, inviteeUid: fromFsDoc(entry.document)?.inviteeUid }))

  const profRes = await fetcher(`${base}/communityProfiles/${encodeURIComponent(uid)}`, { headers })
  if (!profRes.ok) return { status: 404, body: { error: 'حساب الداعي غير موجود' } }
  const balance = Number(fromFsDoc(await profRes.json())?.points) || 0

  // Which of the invitations already have their ledger row. Ids are fixed by the event, so the check is a
  // lookup of the exact ids the claim would have written, not a scan of the ledger.
  const candidateIds = [...new Set(referrals.map(row => referralLedgerId(uid, row.inviteeUid)))]
  let creditedIds = []
  if (candidateIds.length) {
    const bRes = await fetcher(`${base}:batchGet`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ documents: candidateIds.map(id => `${root}/pointsLedger/${id}`) })
    })
    if (!bRes.ok) return { status: 502, body: { error: 'تعذر قراءة سجل النقاط' } }
    creditedIds = [...existingLedgerIds(await bRes.json(), root)]
  }

  const plan = planReferralBonus({ inviterUid: uid, referrals, creditedIds, rate })
  if (plan.error === 'rate') return { status: 400, body: { error: 'معدل مكافأة الدعوة غير محدد في الإعدادات' } }
  if (plan.error) return { status: 400, body: { error: 'uid غير صالح' } }

  const balanceAfter = balance + plan.points
  const preview = {
    uid,
    invitations: referrals.length,
    credited: referrals.length - plan.count,
    missing: plan.count,
    rate: plan.rate,
    points: plan.points,
    balance,
    balanceAfter,
    invitees: plan.missing
  }
  if (mode === 'preview') return { status: 200, body: { ok: true, mode: 'preview', ...preview } }
  if (!plan.count) return { status: 200, body: { ok: true, mode: 'commit', ...preview, fixed: false } }
  if (!Number.isSafeInteger(Number(expectedPoints)) || Number(expectedPoints) !== balanceAfter) {
    return { status: 409, body: { error: 'الرصيد اتغيّر بعد المعاينة — أعد المعاينة', balance, balanceAfter } }
  }

  const built = referralBonusWrites({
    root,
    inviterUid: uid,
    balance,
    missing: plan.missing,
    rate: plan.rate,
    now: nowIso,
    actor: actor.uid || actor.email || 'admin'
  })
  if (built.error) return { status: 500, body: { error: 'تعذر تجهيز الكتابة' } }
  // The commit leaves a row in the audit log, like every other admin action that moves points: the log is read-only
  // for people, not for the actions that record themselves in it.
  built.writes.push({
    currentDocument: { exists: false },
    update: {
      name: `${root}/auditLog/${crypto.randomUUID()}`,
      fields: { ...toFsDoc({ action: 'admin_referral_backfill', uid, actor: actor.email || actor.uid || '', points: plan.points, count: plan.count, before: balance, after: balanceAfter }), ts: { timestampValue: nowIso } }
    }
  })
  const commitRes = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: built.writes }) })
  if (!commitRes.ok) return { status: 409, body: { error: 'تعذر تثبيت المكافأة — الصف موجود بالفعل' } }
  return { status: 200, body: { ok: true, mode: 'commit', ...preview, fixed: true } }
}
