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
  SINGLE_DOCUMENT_KINDS, sourceForDocument,
  documentIdFor,
} from './userSync.js'
import { restoreLocalFromAccount } from './userRestore.js'
import { MAX_BATCH_BYTES, documentBytes, planDocument } from './userSync.js'
import { BASKET_COLLECTION, hasBasketHeld, isBasketAdopted, markBasketAdopted, planBasketAdoption } from './basketAdoption.js'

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

// The document id is decided in userSync.js, where the planner can see it too: a tombstone for an
// entry that was never uploaded carries no fields to fingerprint, so the id is the only thing that
// can recognise it. One implementation, imported here rather than written twice.
export const syncDocumentId = (collection, entry) => documentIdFor(collection, entry)

const loadFirestore = () => import('firebase/firestore')

// Everything the account holds for one collection, with the document id kept so a caller can show
// or update the same document later. A read without a uid is an empty answer, not a sign-in.
export async function readUserCollection({ db, uid, collection, api }) {
  if (!isSyncAccount({ uid })) return { ok: false, reason: 'not-signed-in', entries: [] }
  const fs = api || (await loadFirestore())
  const snapshot = await fs.getDocs(fs.collection(db, SYNC_ROOT, uid, collection))
  // documentId is the document's own id, kept beside the record's id: a record that carries its own
  // id keeps it, and the planner matches documents by documentId so a tombstone is recognised.
  return { ok: true, entries: snapshot.docs.map((item) => ({ id: item.id, documentId: item.id, ...item.data() })) }
}

export async function writeUserEntries({
  db, uid, collection, entries, deviceId, now, api, maxBatchBytes = MAX_BATCH_BYTES,
}) {
  if (!isSyncAccount({ uid })) return { ok: false, reason: 'not-signed-in', written: 0, trimmed: [], skipped: [] }
  const list = entries || []
  if (!list.length) return { ok: true, written: 0, trimmed: [], skipped: [] }
  const fs = api || (await loadFirestore())
  let written = 0
  const trimmed = []
  const skipped = []
  const failed = []
  let failureReason = ''
  let batch = fs.writeBatch(db)
  let pending = []
  let batchBytes = 0
  const commit = async () => {
    if (!pending.length) return
    const sending = pending
    pending = []
    batchBytes = 0
    try {
      await batch.commit()
      written += sending.length
    } catch (error) {
      // The batch did not land, so those records are still only on this phone. They are reported, never
      // swallowed: a sync that fails in silence is a sync the user trusts until they lose a phone.
      failureReason = error?.code || error?.message || 'write-failed'
      for (const item of sending) failed.push({ ...item, reason: 'write-failed' })
    }
    batch = fs.writeBatch(db)
  }
  for (const entry of list) {
    const id = syncDocumentId(collection, entry)
    const planned = planDocument(collection, entry, { uid, deviceId, now })
    // A record that cannot fit even after its photo stays behind is reported, never sent: sending it
    // would fail the commit and take every other record in the batch down with it.
    if (planned.tooLarge) { skipped.push({ id, collection, reason: 'too-large' }); continue }
    // After a batch fails the rest are not attempted: an offline phone fails every batch, and walking
    // the whole list to fail it one record at a time says the same thing more slowly.
    if (failureReason) { failed.push({ id, collection, reason: 'not-attempted' }); continue }
    const size = documentBytes(planned.document)
    if (pending.length && (pending.length >= MAX_BATCH || batchBytes + size > maxBatchBytes)) await commit()
    if (failureReason) { failed.push({ id, collection, reason: 'not-attempted' }); continue }
    batch.set(fs.doc(db, SYNC_ROOT, uid, collection, id), planned.document, { merge: true })
    pending.push({ id, collection })
    batchBytes += size
    if (planned.dropped.length) trimmed.push({ id, collection, dropped: planned.dropped })
  }
  await commit()
  return { ok: failed.length === 0, written, trimmed, skipped, failed, reason: failureReason || undefined }
}

// A delete is a fact about the entry, written to the same document id the entry lives at, so a
// second device that still has the entry sees the tombstone instead of a gap.
//
// What a tombstone is NOT is a flag left on the record. Written with merge:true it used to keep every
// field the record had: the name, the amount, the note, the phone number, the lab result, all still
// sitting in Firestore and readable by anything that reads the collection, while the app showed the
// row as gone. A delete that leaves the data behind is not a delete, and this app holds medical and
// vault records, so the tombstone replaces the document instead of merging into it: the account
// bookkeeping is all that is written, and the fields that were there are gone with the record.
export const TOMBSTONE_FIELDS = Object.freeze(['owner', 'collection', 'deleted', 'deletedAt', 'updatedAt', 'deviceId'])

export function tombstoneDocument({ uid, collection, deviceId, now }) {
  const at = now || new Date().toISOString()
  return {
    owner: uid,
    collection,
    deleted: true,
    deletedAt: at,
    updatedAt: at,
    deviceId: deviceId || '',
  }
}

export async function tombstoneEntry({ db, uid, collection, entry, deviceId, now, api, documentId }) {
  if (!isSyncAccount({ uid })) return { ok: false, reason: 'not-signed-in' }
  const fs = api || (await loadFirestore())
  const document = tombstoneDocument({ uid, collection, deviceId, now })
  // No merge: setDoc replaces the document, so nothing of the deleted record survives the write.
  // The document id is normally built from the entry; a row read back from the account carries its id
  // as a separate field, not as a field of the row, so it can be passed in.
  const id = documentId || syncDocumentId(collection, entry)
  await fs.setDoc(fs.doc(db, SYNC_ROOT, uid, collection, id), document)
  return { ok: true, document }
}

// The first sign-in, end to end: read what the account already holds, plan the upload against it,
// then write only what is missing. It returns the plan as well as the count actually written so the
// caller can say "5 expenses uploaded, 3 already there" instead of guessing, and so the keys that
// deliberately stay on the device are named rather than implied.
// `only` is the save-now path: one collection, read and written, so a row the person just added is on the account before
// they can close the phone. Without it the pass reads every collection to plan a full upload, which is the right shape for
// a daily reconcile and the wrong one for a single tap.
export async function syncDeviceData({ db, storage, user, deviceId, now, api, only = '' }) {
  if (!isSyncAccount(user)) {
    return { ok: false, reason: 'not-signed-in', plans: {}, toWriteCount: 0, skippedCount: 0, written: 0, uploadedKeys: [], deviceOnlyKeys: [] }
  }
  const fs = api || (await loadFirestore())
  const collections = only ? [only] : Object.values(SYNC_COLLECTIONS)
  const remoteByCollection = {}
  for (const collection of collections) {
    const remote = await readUserCollection({ db, uid: user.uid, collection, api: fs })
    remoteByCollection[collection] = remote.entries
  }
  const plan = planMigration(storage, remoteByCollection, { uid: user?.uid })
  let written = 0
  const trimmed = []
  const tooLarge = []
  const failed = []
  for (const [collection, collectionPlan] of Object.entries(plan.plans)) {
    if (!collectionPlan.toWrite.length) continue
    const result = await writeUserEntries({
      db, uid: user.uid, collection, entries: collectionPlan.toWrite, deviceId, now, api: fs,
    })
    written += result.written
    // What had to stay on the phone travels up with the result, so a screen can say it.
    if (result.trimmed?.length) trimmed.push(...result.trimmed)
    if (result.skipped?.length) tooLarge.push(...result.skipped)
    if (result.failed?.length) failed.push(...result.failed)
  }
  // ok:false means the daily marker is left alone, so the next open tries again instead of the phone
  // staying quiet about those records for a day.
  const failedByCollection = failed.reduce((counts, item) => {
    counts[item.collection] = (counts[item.collection] || 0) + 1
    return counts
  }, {})
  return {
    ok: failed.length === 0,
    ...plan,
    written,
    trimmed,
    tooLarge,
    failed,
    failedCount: failed.length,
    failedByCollection,
    reason: failed.length ? (failed[0].reason || 'write-failed') : undefined,
  }
}

// Everything the account holds, read once. The restore uses it; the upload path below keeps its own
// read, so this change does not touch the code that was already reviewed and working.
export async function readAllCollections({ db, uid, api }) {
  if (!isSyncAccount({ uid })) return {}
  const fs = api || (await loadFirestore())
  const byCollection = {}
  for (const collection of Object.values(SYNC_COLLECTIONS)) {
    const remote = await readUserCollection({ db, uid, collection, api: fs })
    byCollection[collection] = remote.entries
  }
  return byCollection
}

// The restore: what the account holds comes back down into the local keys the screens read. It is
// called before the upload pass, so by the time syncDeviceData() plans what to send, the restored
// records are already on this device and already on the account, and nothing is sent back up twice.
export async function restoreFromAccount({ db, storage, user, api }) {
  if (!isSyncAccount(user)) {
    return { ok: false, reason: 'not-signed-in', restoredCount: 0, restoredByCollection: {}, line: null }
  }
  const fs = api || (await loadFirestore())
  const remoteByCollection = await readAllCollections({ db, uid: user.uid, api: fs })
  return { ok: true, ...restoreLocalFromAccount({ remoteByCollection, storage, uid: user?.uid }) }
}

// The one-time basket cleanup, and the only place that decides it has to happen: every basket row on
// the account this phone does not have gets a tombstone, so the errands removed before deletes
// travelled do not come back on the first sync after the update. basketAdoption.js holds the
// reasoning and the cost of it; this is the part that talks to the account.
export async function adoptLocalBasket({ db, storage, user, api, deviceId, syncedBefore = false, now } = {}) {
  if (!isSyncAccount(user)) return { ok: false, reason: 'not-signed-in', firstRun: false, written: 0 }
  if (isBasketAdopted(storage)) return { ok: true, firstRun: false, written: 0 }
  // The gate is positive evidence, not the absence of it: this device must have held a basket row at
  // some point. An empty list on a phone or a tablet that never added an errand is the normal state
  // of that device, and adopting it would delete every errand on the account. Nothing is deleted
  // here, and the marker is left alone so the cleanup can still run on a device that later holds rows.
  if (!hasBasketHeld(storage)) return { ok: true, firstRun: false, written: 0, reason: 'no-basket-here' }
  // Nor does a device that has never synced speak for the account: it has not been reconciled with it
  // once, so its list cannot be the truth about what the account holds.
  if (!syncedBefore) return { ok: true, firstRun: false, written: 0, reason: 'not-synced-yet' }
  const fs = api || (await loadFirestore())
  const remote = await readUserCollection({ db, uid: user.uid, collection: BASKET_COLLECTION, api: fs })
  const plan = planBasketAdoption(remote.entries, storage)
  if (!plan.firstRun) return { ok: true, firstRun: false, written: 0 }
  let written = 0
  // A throw here is the caller's business on purpose: a half-written cleanup must not be marked done,
  // or the rows it missed come back for good.
  for (const entry of plan.tombstones) {
    await tombstoneEntry({
      db, uid: user.uid, collection: BASKET_COLLECTION, entry, deviceId, now, api: fs, documentId: entry.documentId,
    })
    written += 1
  }
  markBasketAdopted(storage)
  return { ok: true, firstRun: true, written, kept: plan.kept, skipped: plan.skipped }
}
