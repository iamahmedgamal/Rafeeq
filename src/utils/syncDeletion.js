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
// A tombstone that could not be written is not a tombstone that does not matter. The row is already
// gone from this device, so the local list will not upload it, and the account keeps it: the next
// restore reads it back and the row he deleted reappears. So a failed write goes into a queue on the
// device (PENDING_DELETIONS_KEY) instead of being dropped, and flushPendingDeletions() drains that
// queue at the start of the next sync, before anything is pulled down. Nothing is lost to a bad
// connection, and nothing depends on the screen that made the delete still existing.
//
// What this deliberately does not do: remove the record from another device that still holds it. A
// restore never destroys local data (userRestore.js rule 1), so the copy on the other phone stays
// until that phone's own screen deletes it. The tombstone stops it coming back, which is the part a
// user notices.

import { isSyncAccount, tombstoneEntry } from './userSyncStore.js'
import { deviceIdFor } from './userDataSyncRunner.js'
import { documentIdFor } from './userSync.js'

export const PENDING_DELETIONS_KEY = 'rfq_pending_deletions'

const readQueue = (storage) => {
  try {
    const raw = storage?.getItem?.(PENDING_DELETIONS_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter((item) => item && item.collection && item.entry) : []
  } catch { return [] }
}

const writeQueue = (storage, list) => {
  try { storage?.setItem?.(PENDING_DELETIONS_KEY, JSON.stringify(list)); return true } catch { return false }
}

const queueIdOf = (collection, entry) => {
  try { return documentIdFor(collection, entry) } catch { return `${collection}:${JSON.stringify(entry)}` }
}

// Keeps a delete that has not reached the account yet. One row per document: pressing delete twice on
// the same record leaves one entry, not two. Returns how many entries were added.
export function queuePendingDeletions(collection, entries, sourceKey = '', storage = null, now = new Date().toISOString()) {
  const list = readQueue(storage)
  const seen = new Set(list.map((item) => queueIdOf(item.collection, item.entry)))
  let added = 0
  for (const entry of entries || []) {
    if (!entry || typeof entry !== 'object') continue
    const row = sourceKey ? { ...entry, sourceKey } : { ...entry }
    const id = queueIdOf(collection, row)
    if (seen.has(id)) continue
    seen.add(id)
    list.push({ collection, entry: row, at: now })
    added += 1
  }
  if (added) writeQueue(storage, list)
  return added
}

export function pendingDeletions(storage) {
  return readQueue(storage)
}

// The delete of a record that is gone from this device but not from the account yet. A failure is
// queued, never dropped, and never fails the delete the user already confirmed.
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
    const queued = queuePendingDeletions(collection, [entry], '', storage, now || new Date().toISOString())
    return { ok: false, reason: 'queued', queued }
  }
}

// How many tombstones go out before the queue is read again. It is a batch size, not a ceiling: a
// delete of a family member with more than two hundred records writes every one of them.
export const TOMBSTONE_BATCH = 200

export function tombstoneBatches(entries, size = TOMBSTONE_BATCH) {
  const list = (entries || []).filter((entry) => entry && typeof entry === 'object')
  const step = Math.max(1, Number(size) || TOMBSTONE_BATCH)
  const batches = []
  for (let start = 0; start < list.length; start += step) batches.push(list.slice(start, start + step))
  return batches
}

// The app's entry point. Fire and forget: a screen calls it after it has already saved the delete.
// One record or several: deleting a family member takes their medications and their records with
// them, and every one of those has to stop existing on the account too.
export async function tombstoneNow(collection, entries, sourceKey = '') {
  const list = (Array.isArray(entries) ? entries : (entries ? [entries] : []))
    .filter((entry) => entry && typeof entry === 'object')
  if (!list.length) return { ok: false, reason: 'no-entry', written: 0 }
  const storage = typeof localStorage === 'undefined' ? null : localStorage
  let auth = null
  let db = null
  try {
    ({ auth, db } = await import('../firebase'))
  } catch {
    // Even loading the client failed, and the deletes still have to survive: they wait in the queue
    // for a sync that can reach the account.
    const queued = queuePendingDeletions(collection, list, sourceKey, storage)
    return { ok: false, reason: 'queued', written: 0, queued, attempted: list.length }
  }
  let written = 0
  let queued = 0
  for (const batch of tombstoneBatches(list)) {
    for (const entry of batch) {
      const result = await noteDeletedEntry(collection, sourceKey ? { ...entry, sourceKey } : entry, { user: auth?.currentUser, db, storage })
      if (result.ok) written += 1
      else if (result.reason === 'queued') queued += 1
    }
  }
  return { ok: written > 0, written, attempted: list.length, queued }
}

// Drains the queue of deletes that never reached the account. Runs at the start of a sync, before the
// account is read, so a row he deleted cannot be restored onto his screen by the pull that follows.
// An entry that fails again stays queued and the next sync tries it again; nothing is retried in a
// loop here, so a dead connection costs one attempt per sync rather than a spinning device.
export async function flushPendingDeletions({ user, db, storage, api, deviceId, now } = {}) {
  const queued = readQueue(storage)
  if (!queued.length) return { ok: true, flushed: 0, remaining: 0, failed: 0 }
  if (!isSyncAccount(user)) return { ok: false, reason: 'not-signed-in', flushed: 0, remaining: queued.length, failed: 0 }
  const id = deviceId || deviceIdFor(storage)
  const stamp = now || new Date().toISOString()
  const remaining = []
  let flushed = 0
  for (const item of queued) {
    try {
      await tombstoneEntry({ db, uid: user.uid, collection: item.collection, entry: item.entry, deviceId: id, now: stamp, api })
      flushed += 1
    } catch {
      remaining.push(item)
    }
  }
  writeQueue(storage, remaining)
  return { ok: remaining.length === 0, flushed, remaining: remaining.length, failed: remaining.length }
}
