// A delete is the one change that cannot travel as an absence.
//
// Every other change is a record that appears, and the sync layer finds it by reading the device and
// the account. A delete is a record that stops being there, and "not on this device" already means
// "not uploaded yet" to the planner: without a tombstone the entry stays on the account, the device
// that still holds it reads it as already uploaded, and the next phone that signs in restores an
// expense the owner deleted months ago. userSyncStore.tombstoneEntry() has always been the write for
// this and nothing in the app called it.
//
// Two shapes. noteDeletedEntry() takes its storage, account and Firestore api as arguments, so it
// runs in node against a fake. tombstoneNow() is what a screen calls: it finds the signed-in account
// itself, and it never throws at a delete the user has already confirmed.
//
// What this deliberately does not do: remove the record from another device that still holds it. A
// restore never destroys local data (userRestore.js rule 1), so the copy on the other phone stays
// until that phone's own screen deletes it. The tombstone stops it coming back, which is the part a
// user notices.

import { isSyncAccount, tombstoneEntry } from './userSyncStore.js'
import { deviceIdFor } from './userDataSyncRunner.js'

export async function noteDeletedEntry(collection, entry, { user, db, storage, api, now } = {}) {
  if (!entry || typeof entry !== 'object') return { ok: false, reason: 'no-entry' }
  if (!isSyncAccount(user)) return { ok: false, reason: 'not-signed-in' }
  try {
    const deviceId = deviceIdFor(storage)
    await tombstoneEntry({
      db,
      uid: user.uid,
      collection,
      entry,
      deviceId,
      now: now || new Date().toISOString(),
      api,
    })
    return { ok: true }
  } catch {
    // A failed tombstone must never fail the delete the user just confirmed. The record is gone from
    // this device, so the next sync uploads nothing for it; the cost of the failure is that the
    // account keeps its copy until a later delete on this entry is recorded.
    return { ok: false, reason: 'failed' }
  }
}

// The app's entry point. Fire and forget: a screen calls it after it has already saved the delete.
// One record or several: deleting a family member takes their medications and their records with
// them, and every one of those has to stop existing on the account too. The cap is there so one
// delete can never turn into hundreds of writes on a free-tier day; anything over it stays on the
// account rather than being dropped silently, and the next sync has nothing to upload for it.
export const MAX_TOMBSTONES_PER_ACTION = 200

export async function tombstoneNow(collection, entries, sourceKey = '') {
  const list = (Array.isArray(entries) ? entries : (entries ? [entries] : []))
    .filter((entry) => entry && typeof entry === 'object')
    .slice(0, MAX_TOMBSTONES_PER_ACTION)
  if (!list.length) return { ok: false, reason: 'no-entry', written: 0 }
  try {
    const { auth, db } = await import('../firebase')
    const storage = typeof localStorage === 'undefined' ? null : localStorage
    let written = 0
    for (const entry of list) {
      const result = await noteDeletedEntry(collection, sourceKey ? { ...entry, sourceKey } : entry, { user: auth.currentUser, db, storage })
      if (result.ok) written += 1
    }
    return { ok: written > 0, written, attempted: list.length }
  } catch {
    return { ok: false, reason: 'failed', written: 0 }
  }
}
