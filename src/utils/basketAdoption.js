// The one-time cleanup of «مشاويري» that this update needed, and nothing else.
//
// The basket is on the account (userSync.js, key rfq_trips) so that opening the app on another phone
// shows the errands he was in the middle of. Until this build, deleting a row from it left nothing
// behind: dropping it out of the array was the whole delete. So every errand removed in the months
// before this build is still sitting on his account as a live document, and an ordinary merge would
// bring the lot back on the first sync after the update, which is the exact thing he reported.
//
// Nothing on a document says whether it was deleted on this phone or added on another one: both are
// simply basket rows this device does not have. So the first sync under this build, on a device that
// has actually held a basket row, takes the local basket as the truth and writes a tombstone for
// every basket row on the account that this phone does not have. "Has held a basket" is a marker this
// device writes itself (BASKET_HELD_KEY) and is the whole gate: an empty list on a phone or a tablet
// that never added an errand says nothing about what he deleted, and reading it as the truth would
// delete every errand on the account. The marker below stops the cleanup from ever running twice,
// and from then on deletes travel as tombstones and a row added on another phone arrives normally.
//
// What this deliberately costs, and why it is the smaller wrong: a row added on a second phone that
// has not synced since this build lands in the "not on this phone" set and is deleted instead of
// shown. Ahmed uses one phone, and of the two ways to be wrong this is the one that never shows him
// an errand he did not add. Once every account has synced once under a build that tombstones its
// deletes, this file, its marker and its call site can be deleted without touching anything else.

import { documentIdFor } from './userSync.js'

export const BASKET_COLLECTION = 'expenses'
export const BASKET_KEY = 'rfq_trips'
export const BASKET_ADOPTED_KEY = 'rfq_trips_adopted'
// The positive evidence the cleanup needs. "Empty" is the normal state of any phone or tablet that
// never added an errand, so an empty list cannot be read as "he deleted everything". This marker is
// written whenever this device stores a basket row, and only a device that carries it may speak for
// what should be deleted on the account.
export const BASKET_HELD_KEY = 'rfq_trips_held'

const parse = (raw) => {
  if (raw == null) return undefined
  if (typeof raw !== 'string') return raw
  try { return JSON.parse(raw) } catch { return raw }
}

// The document a basket row lives at. The row is keyed by k (service plus request case), and the
// document id is built from it, so the same errand added on two phones is one document.
export function basketDocumentId(entry) {
  return documentIdFor(BASKET_COLLECTION, { ...entry, sourceKey: BASKET_KEY })
}

export function isBasketAdopted(storage) {
  try { return Boolean(storage?.getItem?.(BASKET_ADOPTED_KEY)) } catch { return false }
}

// Called by the screen that stores the basket, every time it stores one that has rows in it.
export function markBasketHeld(storage, at = '1') {
  try { storage?.setItem?.(BASKET_HELD_KEY, at); return true } catch { return false }
}

export function hasBasketHeld(storage) {
  try { return Boolean(storage?.getItem?.(BASKET_HELD_KEY)) } catch { return false }
}

export function markBasketAdopted(storage, at = '1') {
  try { storage?.setItem?.(BASKET_ADOPTED_KEY, at); return true } catch { return false }
}

// Which rows on the account this phone does not have, and so get a tombstone. Pure: it reads storage
// and returns the plan, so the decision is checkable without a network.
export function planBasketAdoption(remoteEntries, storage) {
  if (isBasketAdopted(storage)) return { firstRun: false, tombstones: [], kept: 0, skipped: 0 }
  const local = parse(storage?.getItem?.(BASKET_KEY))
  const have = new Set((Array.isArray(local) ? local : []).map((entry) => basketDocumentId(entry)))
  const tombstones = []
  let kept = 0
  let skipped = 0
  for (const entry of remoteEntries || []) {
    if (!entry || typeof entry !== 'object') { skipped += 1; continue }
    // Already deleted: the account has learned about it and there is nothing to add.
    if (entry.deleted === true) continue
    // The same collection carries the expense log, the budget history and the transit log. Only the
    // basket is adopted here; everything else is left exactly as it is.
    if (entry.sourceKey !== BASKET_KEY) { skipped += 1; continue }
    const id = String(entry.documentId || entry.id || basketDocumentId(entry))
    if (have.has(id)) { kept += 1; continue }
    // The row keeps its k so the tombstone lands on the document the row lives at; the document id is
    // carried explicitly as well, because the id a row was read with is not a field of the row.
    tombstones.push({ k: entry.k, sourceKey: BASKET_KEY, documentId: id })
  }
  return { firstRun: true, tombstones, kept, skipped }
}
