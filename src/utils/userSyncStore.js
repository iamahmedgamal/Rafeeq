// The Firestore side of the user's own data. userSync.js decides what a document is and what an
// import may do; this file is the only place that talks to the network, and it is small on purpose
// so the rules above it stay testable without one.
//
// Two things it refuses to do. It never signs anyone in: ensureAuth() falls back to an anonymous
// session, and an anonymous uid is a stranger's uid, so data written under it would be stranded the
// moment the real sign-in happens. It also never hard-deletes: a delete is a tombstone document, so
// a device that still holds the entry learns it was deleted instead of uploading it again.
//
// The firestore module is injected (and only imported lazily when it is not) so the tests run in
// node against a fake, and nothing here needs a browser or a network to be checked.

import {
  SYNC_COLLECTIONS, planMigration, toDocument, fingerprintFor,
} from './userSync.js'

export const SYNC_ROOT = 'users'

// Firestore rejects a batch over 500 writes. 400 leaves room for the commit itself and keeps one
// failed batch small enough to retry without thinking about which half landed.
export const MAX_BATCH = 400

// A signed-in account is the only thing user data may be written under. isAnonymous is true on the
// silent session ensureAuth() creates, and false on a real Google or email sign-in.
export function isSyncAccount(user) {
  return Boolean(user && typeof user.uid === 'string' && user.uid && user.isAnonymous !== true)
}

export function syncCollectionPath(uid, collection) {
  return `${SYNC_ROOT}/${uid}/${collection}`
}

// A document id that is the same on every device for the same entry. An entry that already carries
// its own local id keeps it, so editing an amount updates the document instead of leaving the old
// one behind; an entry without one is keyed by its fingerprint, which is what makes the same
// expense typed on two phones land on one document rather than two.
const fnv1a = (text) => {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

const sanitizeId = (value) => String(value).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120)

export function syncDocumentId(collection, entry) {
  const local = String(entry?.id ?? entry?.key ?? '').trim()
  if (local) return `${collection}_${sanitizeId(local)}`
  return `${collection}_fp_${fnv1a(fingerprintFor(collection, entry))}`
}

const loadFirestore = () => import('firebase/firestore')

// Everything the account holds for one collection, with the document id kept so a caller can show
// or update the same document later. A read without a uid is an empty answer, not a sign-in.
export async function readUserCollection({ db, uid, collection, api }) {
  if (!isSyncAccount({ uid })) return { ok: false, reason: 'not-signed-in', entries: [] }
  const fs = api || (await loadFirestore())
  const snapshot = await fs.getDocs(fs.collection(db, SYNC_ROOT, uid, collection))
  return { ok: true, entries: snapshot.docs.map((item) => ({ id: item.id, ...item.data() })) }
}

export async function writeUserEntries({ db, uid, collection, entries, deviceId, now, api }) {
  if (!isSyncAccount({ uid })) return { ok: false, reason: 'not-signed-in', written: 0 }
  const list = entries || []
  if (!list.length) return { ok: true, written: 0 }
  const fs = api || (await loadFirestore())
  let written = 0
  for (let start = 0; start < list.length; start += MAX_BATCH) {
    const batch = fs.writeBatch(db)
    for (const entry of list.slice(start, start + MAX_BATCH)) {
      const document = toDocument(collection, entry, { uid, deviceId, now })
      batch.set(fs.doc(db, SYNC_ROOT, uid, collection, syncDocumentId(collection, entry)), document, { merge: true })
      written += 1
    }
    await batch.commit()
  }
  return { ok: true, written }
}

// A delete is a fact about the entry, written to the same document id the entry lives at. Nothing
// is removed, so a second device that still has the entry sees the tombstone instead of a gap.
export async function tombstoneEntry({ db, uid, collection, entry, deviceId, now, api }) {
  if (!isSyncAccount({ uid })) return { ok: false, reason: 'not-signed-in' }
  const fs = api || (await loadFirestore())
  const at = now || new Date().toISOString()
  await fs.setDoc(
    fs.doc(db, SYNC_ROOT, uid, collection, syncDocumentId(collection, entry)),
    {
      owner: uid,
      collection,
      deleted: true,
      deletedAt: at,
      updatedAt: at,
      deviceId: deviceId || '',
    },
    { merge: true },
  )
  return { ok: true }
}

// The first sign-in, end to end: read what the account already holds, plan the upload against it,
// then write only what is missing. It returns the plan as well as the count actually written so the
// caller can say "5 expenses uploaded, 3 already there" instead of guessing, and so the keys that
// deliberately stay on the device are named rather than implied.
export async function syncDeviceData({ db, storage, user, deviceId, now, api }) {
  if (!isSyncAccount(user)) {
    return { ok: false, reason: 'not-signed-in', plans: {}, toWriteCount: 0, skippedCount: 0, written: 0, uploadedKeys: [], deviceOnlyKeys: [] }
  }
  const fs = api || (await loadFirestore())
  const remoteByCollection = {}
  for (const collection of Object.values(SYNC_COLLECTIONS)) {
    const remote = await readUserCollection({ db, uid: user.uid, collection, api: fs })
    remoteByCollection[collection] = remote.entries
  }
  const plan = planMigration(storage, remoteByCollection)
  let written = 0
  for (const [collection, collectionPlan] of Object.entries(plan.plans)) {
    if (!collectionPlan.toWrite.length) continue
    const result = await writeUserEntries({
      db, uid: user.uid, collection, entries: collectionPlan.toWrite, deviceId, now, api: fs,
    })
    written += result.written
  }
  return { ok: true, ...plan, written }
}
