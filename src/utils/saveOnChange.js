// Saving the moment it changes. The daily pass is a reconcile, not a save: a row added at 9 and a phone wiped at 9:00:05
// left the account without it. This listens to the events the app already fires when something is written to the device
// and uploads that one collection immediately - no debounce for a finished action, because the person may close the phone
// in the next second, and no reads beyond the one collection being written.
import { runUserDataSync } from './userDataSyncRunner.js'
import { SYNC_COLLECTIONS } from './userSync.js'
import { EXPENSES_CHANGED_EVENT } from './expensesStore.js'

/** Events the app already fires, and the one collection each of them touches. */
export const SAVE_ON_CHANGE_EVENTS = Object.freeze({
  [EXPENSES_CHANGED_EVENT]: SYNC_COLLECTIONS.expenses,
})

/**
 * Uploads one collection now. Returns the run's result so a caller can report it; never throws.
 * A run already in flight for the same collection is not started twice: the second change is folded into the next one.
 */
export function createSaveOnChange({ user, storage, db, now = Date.now, run = runUserDataSync, win = null }) {
  const inFlight = new Map()
  return function saveNow(collection) {
    if (!collection) return Promise.resolve(null)
    if (inFlight.has(collection)) return inFlight.get(collection)
    const promise = Promise.resolve()
      .then(() => run({ user, storage, db, win, now: now(), only: collection }))
      .catch(error => ({ ok: false, reason: String(error?.message || error), only: collection }))
      .finally(() => { inFlight.delete(collection) })
    inFlight.set(collection, promise)
    return promise
  }
}

/** Wires the events to the save. Returns the detach function. */
export function startSaveOnChange({ user, storage, db, win = null, now = Date.now, run = runUserDataSync }) {
  if (!win || !win.addEventListener) return () => {}
  const saveNow = createSaveOnChange({ user, storage, db, now, run, win })
  const handlers = Object.entries(SAVE_ON_CHANGE_EVENTS).map(([event, collection]) => {
    const handler = () => { saveNow(collection) }
    win.addEventListener(event, handler)
    return () => win.removeEventListener(event, handler)
  })
  return () => handlers.forEach(detach => detach())
}
