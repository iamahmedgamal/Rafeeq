import { fromFsDoc, toFsDoc } from './_firebaseAdmin.js'
import { isStoredUsername } from '../src/utils/usernames.js'

// Prepare a single atomic profile/name-registry commit. Never delete a claim owned by another UID.
export async function usernameClaimWrites({ base, headers, projectId, uid, previous, next, actor = '', nowIso, fetcher = fetch }) {
  const fail = (status, code, error) => ({ ok: false, status, code, error })
  if (previous === next) return { ok: true, writes: [] }
  if (!isStoredUsername(next)) return fail(400, 'username_invalid', 'اسم المستخدم غير صالح. مسح الاسم الحالي مش متاح من هنا.')
  const name = value => `projects/${projectId}/databases/(default)/documents/usernames/${value}`
  const response = await fetcher(`${base}/usernames/${encodeURIComponent(next)}`, { headers })
  let precondition
  if (response.ok) {
    const raw = await response.json(), claim = fromFsDoc(raw)
    if (claim.uid !== uid || !raw.updateTime) return fail(409, 'username_taken', 'اسم المستخدم مستخدم بالفعل أو ملكيته محتاجة مراجعة.')
    precondition = { updateTime: raw.updateTime }
  } else if (response.status === 404) precondition = { exists: false }
  else return fail(503, 'username_unconfirmed', 'تعذر تأكيد توافر اسم المستخدم. مفيش تغيير اتحفظ.')
  const writes = []
  if (isStoredUsername(previous)) {
    const oldResponse = await fetcher(`${base}/usernames/${encodeURIComponent(previous)}`, { headers })
    if (oldResponse.ok) {
      const old = await oldResponse.json(), claim = fromFsDoc(old)
      if (claim.uid === uid) {
        if (!old.updateTime) return fail(409, 'username_previous_unconfirmed', 'تعذر تأكيد نسخة حجز الاسم السابق.')
        writes.push({ delete: name(previous), currentDocument: { updateTime: old.updateTime } })
      }
    } else if (oldResponse.status !== 404) return fail(503, 'username_previous_unconfirmed', 'تعذر تأكيد حجز الاسم السابق. مفيش تغيير اتحفظ.')
  }
  writes.push({ currentDocument: precondition, update: { name: name(next), fields: toFsDoc({ uid, updatedAt: nowIso, ...(actor ? { assignedBy: actor } : {}) }) } })
  return { ok: true, writes }
}
