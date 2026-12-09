// A write that resolved is not a write the server has.
//
// firebase.js opens Firestore with persistentLocalCache, so addDoc and updateDoc resolve as soon as
// the write is queued on the phone. Every screen that answers a suggestion with «وصلنا اقتراحك
// واتحفظ» has to read the document back from the server first, and this is that read in one place:
// the next screen that stores a record cannot quietly skip it, and a read that fails (offline, no
// permission) is a failure, not a pass.
const NOT_CONFIRMED = 'الاقتراح ما وصلش للسيرفر. اللي كتبته لسه عندك، جرّب تاني.'

export const WRITE_NOT_CONFIRMED = NOT_CONFIRMED

// True only when the server's own copy of this document exists.
export async function confirmDocument(fs, ref) {
  let snap
  try {
    snap = await fs.getDocFromServer(ref)
  } catch {
    return false
  }
  if (typeof snap?.exists === 'function') return snap.exists()
  return Boolean(snap && (typeof snap.data === 'function' ? snap.data() : null))
}

// addDoc, then prove it: the id it returns is only usable once the document is on the server.
export async function addConfirmed({ db, path, payload, api } = {}) {
  const fs = api || (await import('firebase/firestore'))
  const ref = await fs.addDoc(fs.collection(db, path), payload)
  if (!(await confirmDocument(fs, ref))) throw new Error(NOT_CONFIRMED)
  return { ok: true, id: ref.id }
}

// The server's copy of a document, or null when it is not there or could not be read. The screens
// that flip a switch optimistically use this to check the value the server actually holds before
// they say it was saved, and api is injectable so the check runs in node against a fake.
export async function readDocumentNow(ref, api) {
  const fs = api || (await import('firebase/firestore'))
  try {
    const snap = await fs.getDocFromServer(ref)
    if (!snap) return null
    if (typeof snap.exists === 'function' && !snap.exists()) return null
    return typeof snap.data === 'function' ? snap.data() : null
  } catch {
    return null
  }
}
