// When the device-to-account sync runs. Kept apart from the store so the decision is testable on its
// own: an anonymous session never runs, a signed-in account runs once a day at most, and a failed
// run leaves the marker alone so the next open tries again instead of staying silent for a day.
//
// Nothing here draws anything. It reports what it did through the 'rfq-user-sync' event so a screen
// can say "5 مصروفات اترفعت" when there is wording for it, and it stays quiet otherwise.

import { isSyncAccount, syncDeviceData, restoreFromAccount, adoptLocalBasket } from './userSyncStore.js'
import { flushPendingDeletions } from './syncDeletion.js'
import { sizeLimitLine } from './userSync.js'
import { syncFailedLine, syncUnreachableLine } from './userRestore.js'
import { watchVisibility, isVisible } from './pageVisibility.js'

export const SYNC_RUN_KEY = 'rfq_user_sync_last'
export const SYNC_DEVICE_KEY = 'rfq_device_id'
export const SYNC_EVENT = 'rfq-user-sync'
export const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000

const read = (storage, key) => {
  try { return storage?.getItem ? storage.getItem(key) : null } catch { return null }
}

// A stable id for this device, made once. It is not a fingerprint of anything: it only tells one
// device's writes from another's when two of them touch the same document.
export function deviceIdFor(storage, random = Math.random) {
  const existing = read(storage, SYNC_DEVICE_KEY)
  if (existing) return existing
  const made = 'dev_' + Date.now().toString(36) + Math.floor(random() * 1e6).toString(36)
  try { storage?.setItem?.(SYNC_DEVICE_KEY, made) } catch {}
  return made
}

export function shouldRunSync(user, storage, now = Date.now()) {
  if (!isSyncAccount(user)) return false
  const last = Number(read(storage, SYNC_RUN_KEY) || 0)
  if (!Number.isFinite(last) || last <= 0) return true
  return now - last >= SYNC_INTERVAL_MS
}

// Runs the first-sign-in upload and the daily catch-up. Returns the plan so a caller can show it;
// an anonymous or signed-out device gets ok:false and no writes.
export async function runUserDataSync({ user, storage, db, api, win = null, now = Date.now() }) {
  if (!isSyncAccount(user)) return { ok: false, reason: 'not-signed-in', written: 0 }
  if (!shouldRunSync(user, storage, now)) return { ok: true, skipped: true, reason: 'recently-run', written: 0 }
  // A phone that has never synced is a new phone, and an empty basket on it is not the truth about
  // anything: adopting it would delete every errand on the account. The cleanup therefore only runs
  // where there is a basket worth trusting, which is a device that has synced before. On a new phone
  // it is marked done instead, so the rows simply restore and nothing is deleted from under him.
  const syncedBefore = Boolean(read(storage, SYNC_RUN_KEY))
  const deviceId = deviceIdFor(storage)
  const target = win || (typeof window === 'undefined' ? null : window)
  let restored = { restoredByCollection: {}, restoredCount: 0, removedByCollection: {}, removedCount: 0, line: null, removedLine: null }
  let adopted = { ok: true, firstRun: false, written: 0 }
  let queued = { ok: true, flushed: 0, remaining: 0 }
  let result = { ok: false, written: 0, trimmed: [], failed: [], failedCount: 0, failedByCollection: {} }
  let unreachable = null
  try {
    // Deletes first, and before anything is pulled down. A tombstone that could not be written when he
    // pressed delete waits in a queue on this device, and a restore that ran ahead of it would put the
    // row he deleted back on his screen while the account kept it.
    queued = await flushPendingDeletions({ db, storage, user, api, deviceId })
    // The basket's one-time cleanup runs before the restore, and this order is the whole point: it
    // writes a tombstone for every errand the account still holds and this phone no longer does, and a
    // restore that ran first would put those errands back on the screen before they could be deleted.
    // If it throws, the run stops here, the day stays unmarked and the next open tries again, rather
    // than showing him the rows he removed.
    adopted = await adoptLocalBasket({ db, storage, user, api, deviceId, syncedBefore, now: new Date(now).toISOString() })
    // Down before up. What the account holds lands on this device first, so the upload plan below sees
    // it as already on the account and does not send the same record back as a new one.
    restored = await restoreFromAccount({ db, storage, user, api })
    result = await syncDeviceData({ db, storage, user, deviceId, now: new Date(now).toISOString(), api })
  } catch (error) {
    // A read or a write that threw is the case a silent sync hides best: the records the person just
    // made are on the phone, and nothing on the screen says they never left it.
    unreachable = String(error?.code || error?.message || 'sync-failed')
  }
  if (result.ok && !unreachable) {
    try { storage?.setItem?.(SYNC_RUN_KEY, String(now)) } catch {}
  }
  const failedByCollection = result.failedByCollection || {}
  const failedLine = unreachable ? syncUnreachableLine() : syncFailedLine(failedByCollection)
  const detail = {
    written: result.written || 0,
    skippedCount: result.skippedCount,
    uploadedKeys: result.uploadedKeys,
    restored: restored.restoredByCollection || {},
    restoredCount: restored.restoredCount || 0,
    removed: restored.removedByCollection || {},
    removedCount: restored.removedCount || 0,
    line: restored.line || null,
    removedLine: restored.removedLine || null,
    keptOnDevice: result.trimmed || [],
    keptOnDeviceLine: sizeLimitLine(result.trimmed || []),
    failed: result.failed || [],
    failedCount: unreachable ? 0 : (result.failedCount || 0),
    failedByCollection,
    failedLine,
    unreachable,
  }
  try {
    if (target && typeof target.dispatchEvent === 'function') {
      target.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail }))
    }
  } catch {}
  // A screen that is already open read its records when it opened. A record that came down from the
  // account has to reach that screen now, not on the next launch: signing in on a new phone and then
  // seeing an empty expenses screen until the app is restarted is the same data, shown as missing.
  // A delete that landed on this device is as much a change to a screen as a record that arrived, so
  // both directions are announced with the same events.
  const announced = {}
  for (const map of [restored.restoredByCollection || {}, restored.removedByCollection || {}]) {
    for (const [collection, count] of Object.entries(map)) announced[collection] = (announced[collection] || 0) + Number(count || 0)
  }
  announceRestored(announced, target)
  return {
    ...result,
    restoredByCollection: restored.restoredByCollection || {},
    restoredCount: restored.restoredCount || 0,
    removedByCollection: restored.removedByCollection || {},
    removedCount: restored.removedCount || 0,
    line: restored.line || null,
    removedLine: restored.removedLine || null,
    failedLine,
    unreachable,
    basketAdopted: adopted,
    pendingDeletions: queued,
    keptOnDeviceLine: sizeLimitLine(result.trimmed || []),
  }
}

// The store events a restore has to ring, one per collection that has a screen listening today. A
// collection with no listener is left out on purpose: an event nobody hears is noise, and the value
// of this list is that each name is a real screen's refresh hook.
export const RESTORED_EVENTS = Object.freeze({
  expenses: 'rfq-expenses-changed',
  family: 'rfq_family_changed',
  meds: 'rfq_family_changed',
})

export const RESTORED_EVENT = 'rfq-local-data-restored'

// Says which collections the restore wrote, and nudges the screens that hold them. Returns the event
// names it rang so a caller (or a test) can see what was announced.
export function announceRestored(restoredByCollection = {}, win = null) {
  const collections = Object.keys(restoredByCollection || {})
    .filter((key) => Number(restoredByCollection[key]) > 0)
  if (!collections.length) return []
  const names = [...new Set(collections.map((key) => RESTORED_EVENTS[key]).filter(Boolean))]
  try {
    if (win && typeof win.dispatchEvent === 'function') {
      win.dispatchEvent(new CustomEvent(RESTORED_EVENT, { detail: { collections } }))
      for (const name of names) win.dispatchEvent(new Event(name))
    }
  } catch {}
  return names
}

// When the device-to-account sync runs, as a live thing rather than one moment.
//
// The daily marker is what keeps the free-tier reads down, and it stays the gate. What changes is
// the trigger: an Android WebView is not a page that is opened and closed, it is a process that can
// sit in memory for a week. With the mount-only trigger, a phone left open never ran the sync again,
// so the records another device added never arrived and nothing on the phone said why. Now the check
// also runs whenever the app comes back to the screen, and the marker decides whether it does any
// work; a check inside the same day costs nothing because shouldRunSync() answers before a read.
export function startUserDataSync({ user, storage, db, api, doc = null, win = null, now = Date.now, run = runUserDataSync }) {
  if (!isSyncAccount(user)) return () => {}
  let stopped = false
  let inflight = null
  const kick = () => {
    if (stopped) return Promise.resolve(null)
    if (!shouldRunSync(user, storage, now())) return Promise.resolve(null)
    if (inflight) return inflight
    inflight = Promise.resolve()
      .then(() => run({ user, storage, db, api, win, now: now() }))
      .catch(() => null)
      .finally(() => { inflight = null })
    return inflight
  }
  kick()
  const detach = watchVisibility(doc, () => { if (isVisible(doc)) kick() })
  return () => { stopped = true; detach() }
}
