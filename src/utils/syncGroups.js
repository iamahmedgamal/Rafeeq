// The Firestore side of the phone's sync lane, and the one call that runs it.
//
// Everything below the adapter is already tested without a network: syncShape decides the shape, syncEngine one pass,
// syncLegacyFold the migration. This file is the only place that knows Firestore exists, and it is deliberately thin -
// a path, a read, a write - so the part that cannot be tested offline is as small as it can be.

import { foldLegacyIntoLocal } from './syncLegacyFold.js'
import { syncOnce } from './syncEngine.js'
import { SYNC_COLLECTION } from './syncShape.js'

const SYNC_ROOT = 'users'

const loadFirestore = () => import('firebase/firestore')

/**
 * The two reads and one write the engine needs, over `users/{uid}/sync/{docId}`.
 *
 * `readDoc` throws on anything that is not "the document is not there", including a refusal by the rules: the engine
 * treats a throw as "do not write", which is the only safe reading when the payload it would replace was never seen.
 */
export function firestoreSyncBackend({ db, uid, api }) {
  const ref = docId => api.doc(db, SYNC_ROOT, uid, SYNC_COLLECTION, docId)
  return {
    async readDoc(docId) {
      const target = ref(docId)
      // From the server, not the cache: this value decides whether another device's write is kept or overwritten.
      const snapshot = api.getDocFromServer ? await api.getDocFromServer(target) : await api.getDoc(target)
      if (!snapshot.exists()) throw Object.assign(new Error('not-found'), { code: 'not-found' })
      return snapshot.data()
    },
    async writeDoc(docId, data) {
      await api.setDoc(ref(docId), data)
    },
    async readCollection(collection) {
      const snapshot = await api.getDocs(api.collection(db, SYNC_ROOT, uid, collection))
      return snapshot.docs.map(item => ({ documentId: item.id, ...item.data() }))
    },
  }
}

/**
 * One run: fold the browser's old per-row documents into the groups once, then one sync pass.
 *
 * A fold that fails changes nothing and is reported as failed; the pass still runs, because the data on this device is
 * the user's data whether or not the old documents could be read.
 */
export async function runGroupSync({ storage, db, user, api, now = Date.now() }) {
  const uid = user?.uid
  if (!uid || user?.isAnonymous) return { ok: false, reason: 'not-signed-in' }
  const fs = api || (await loadFirestore())
  const backend = firestoreSyncBackend({ db, uid, api: fs })
  const fold = await foldLegacyIntoLocal({
    uid,
    readLegacy: collection => backend.readCollection(collection),
    storage,
    now,
  })
  const pass = await syncOnce({ uid, readDoc: backend.readDoc, writeDoc: backend.writeDoc, storage, now })
  return { ok: Boolean(pass.ok), fold, pass }
}
