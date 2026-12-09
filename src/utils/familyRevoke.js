// Telling the owner a member lost access is a claim about who can still read the family's records.
//
// Firestore here is local-first (firebase.js opens it with persistentLocalCache), so updateDoc()
// resolves once the write is queued on the device, not when the server commits it. A screen that
// reports success on that promise says the door is closed while it is still open, and the person who
// removed the member stops watching. So the document is read back from the server and the answer to
// that read is what gets reported. Offline, the read itself throws, which is also the right answer:
// not confirmed.
import { addDoc, arrayRemove, collection, doc, getDocFromServer, updateDoc } from 'firebase/firestore'

export async function revokeFamilyMember({ db, familyId, uid, myUid, api, now } = {}) {
  if (!familyId || !uid) throw new Error('تعذر إزالة العضو: بيانات الأسرة ناقصة.')
  const fs = api || { addDoc, arrayRemove, collection, doc, getDocFromServer, updateDoc }
  const ref = fs.doc(db, 'families', familyId)
  await fs.updateDoc(ref, { memberUids: fs.arrayRemove(uid) })
  await fs.addDoc(fs.collection(db, 'families', familyId, 'audit'), {
    action: 'member_revoked',
    targetUid: uid,
    by: myUid,
    ts: now || new Date().toISOString(),
  })
  // From the server, not from the cache: the cache already agrees with the write we just made.
  const after = await fs.getDocFromServer(ref)
  const data = typeof after?.data === 'function' ? after.data() : null
  const members = Array.isArray(data?.memberUids) ? data.memberUids : null
  if (!members) throw new Error('تعذر التأكد من إلغاء الصلاحية. جرّب تاني.')
  if (members.includes(uid)) throw new Error('الصلاحية لسه مفتوحة على السيرفر. جرّب تاني.')
  return { ok: true, memberUids: members }
}
