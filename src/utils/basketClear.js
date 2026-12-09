// The errands the account still holds that were deleted before a delete could travel.
//
// Until tombstones existed, removing a row from «مشاويري» only dropped it out of this phone's array:
// the account kept a live document for it. The one-time cleanup in basketAdoption.js was supposed to
// take care of those, and it cannot, for a reason worth writing down: by the time it runs, an earlier
// build has already restored the rows onto this phone, and its rule is "keep every row this phone
// has". So it keeps them, marks itself done, and never runs again. Nothing else looks at them.
//
// And nothing can tell them apart from the rows he did add. A restore strips the document's own
// fields (userRestore.js stripDocumentFields), so a row that came down from the account and a row he
// added from a service screen arrive as the same five fields: k, svc, name, v, fee, feePicked. There
// is no flag on either side that means "this one was deleted months ago".
//
// That leaves one honest way to clear them: say so, once, on purpose. clearAccountBasket() writes a
// tombstone for every live row the account holds and empties the local basket, which is what the
// owner is already doing by hand, one row at a time. The tombstone is what makes it final: the next
// restore has nothing left to bring back.
//
// The order matters and is the whole safety of it. Every tombstone first, the local list last: a
// phone emptied before the account was would upload its rows again on the next sync and put them
// straight back. A write that throws leaves both sides exactly as they were, so the answer is a
// failure he can retry, never a basket that looks empty and comes back.

import { readUserCollection, tombstoneEntry, isSyncAccount } from './userSyncStore.js'
import { deviceIdFor } from './userDataSyncRunner.js'
import { BASKET_COLLECTION, BASKET_KEY, markBasketAdopted } from './basketAdoption.js'

export const BASKET_STORAGE_KEY = BASKET_KEY

// What the account holds, tombstoned, then the local list emptied. Testable without a network: db,
// storage and the Firestore api are passed in.
export async function clearAccountBasket({ user, db, storage, api, deviceId, now } = {}) {
  if (!isSyncAccount(user)) return { ok: false, reason: 'not-signed-in', tombstoned: 0 }
  const fs = api || (await import('firebase/firestore'))
  const remote = await readUserCollection({ db, uid: user.uid, collection: BASKET_COLLECTION, api: fs })
  const entries = remote.entries || []
  // Only the basket. The same collection carries the expense log, the budget history and the transit
  // log, and this touches none of them.
  const live = entries.filter((entry) => entry && entry.deleted !== true && entry.sourceKey === BASKET_KEY)
  const id = deviceId || deviceIdFor(storage)
  const stamp = now || new Date().toISOString()
  let tombstoned = 0
  for (const entry of live) {
    await tombstoneEntry({
      db,
      uid: user.uid,
      collection: BASKET_COLLECTION,
      entry: { k: entry.k, sourceKey: BASKET_KEY },
      deviceId: id,
      now: stamp,
      api: fs,
      documentId: entry.documentId,
    })
    tombstoned += 1
  }
  try { storage?.setItem?.(BASKET_STORAGE_KEY, '[]') } catch {}
  markBasketAdopted(storage)
  return { ok: true, tombstoned, skipped: entries.length - live.length }
}

// The screen's entry point: finds the signed-in account itself, and answers instead of throwing so a
// button can say what happened.
export async function clearBasketNow() {
  const storage = typeof localStorage === 'undefined' ? null : localStorage
  let auth = null
  let db = null
  try {
    ({ auth, db } = await import('../firebase'))
  } catch {
    return { ok: false, reason: 'no-client', tombstoned: 0 }
  }
  try {
    return await clearAccountBasket({ user: auth?.currentUser, db, storage })
  } catch (error) {
    return { ok: false, reason: 'failed', error: String(error?.message || error), tombstoned: 0 }
  }
}
