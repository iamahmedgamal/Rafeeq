// When the device-to-account sync runs. Kept apart from the store so the decision is testable on its
// own: an anonymous session never runs, a signed-in account runs once a day at most, and a failed
// run leaves the marker alone so the next open tries again instead of staying silent for a day.
//
// Nothing here draws anything. It reports what it did through the 'rfq-user-sync' event so a screen
// can say "5 مصروفات اترفعت" when there is wording for it, and it stays quiet otherwise.

import { isSyncAccount, syncDeviceData, restoreFromAccount } from './userSyncStore.js'
import { sizeLimitLine } from './userSync.js'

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
export async function runUserDataSync({ user, storage, db, api, now = Date.now() }) {
  if (!isSyncAccount(user)) return { ok: false, reason: 'not-signed-in', written: 0 }
  if (!shouldRunSync(user, storage, now)) return { ok: true, skipped: true, reason: 'recently-run', written: 0 }
  const deviceId = deviceIdFor(storage)
  // Down before up. What the account holds lands on this device first, so the upload plan below sees
  // it as already on the account and does not send the same record back as a new one.
  const restored = await restoreFromAccount({ db, storage, user, api })
  const result = await syncDeviceData({ db, storage, user, deviceId, now: new Date(now).toISOString(), api })
  if (result.ok) {
    try { storage?.setItem?.(SYNC_RUN_KEY, String(now)) } catch {}
    try {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent(SYNC_EVENT, {
          detail: {
            written: result.written,
            skippedCount: result.skippedCount,
            uploadedKeys: result.uploadedKeys,
            restored: restored.restoredByCollection || {},
            restoredCount: restored.restoredCount || 0,
            line: restored.line || null,
            keptOnDevice: result.trimmed || [],
            keptOnDeviceLine: sizeLimitLine(result.trimmed || []),
          },
        }))
      }
    } catch {}
  }
  return {
    ...result,
    restoredByCollection: restored.restoredByCollection || {},
    restoredCount: restored.restoredCount || 0,
    line: restored.line || null,
    keptOnDeviceLine: sizeLimitLine(result.trimmed || []),
  }
}

