// Folding the web's old per-row documents into the phone's per-group documents, once, without destroying anything.
//
// Until 20 December 2026 the web wrote one document per record into users/{uid}/expenses, /budgets and /khatma. The
// phone writes one document per group under users/{uid}/sync. A user who used both has the same expenses twice, in two
// shapes, on one account. This reads the old documents, rebuilds the local values they describe, and merges them into
// local storage so the next sync pass uploads them in the phone's shape (main's ruling: option ب, non-destructive).
//
// The rules that make it safe:
//   - Nothing on the account is deleted. The old documents stay exactly where they are; only the writing stops.
//   - Nothing is applied until every collection has been read and every value rebuilt: a fold that fails halfway writes
//     nothing at all, so a user never sees their expenses go backwards.
//   - Newer wins. An entry whose updatedAt is newer than the newest old document keeps its place; when neither side
//     carries a usable time, the copy on the account wins, because that is the copy more than one device already shows.
//   - Idempotent. Running it again finds the old documents no newer than local data and writes nothing.

import { LOCAL_SOURCES, DOCUMENT_FIELDS, SINGLE_DOCUMENT_KINDS, fingerprintFor } from './userSync.js'
import { SYNC_KEYS, SYNC_DOCS, docIdForKey, FOLD_MARKER_KEY, markerOwner } from './syncShape.js'

export { FOLD_MARKER_KEY, markerOwner }

/** The old collections this fold reads. */
export const LEGACY_COLLECTIONS = Object.freeze(['expenses', 'budgets', 'khatma'])

/** Local keys that have a home in the phone's groups. Everything else keeps its old collection, unwritten by the fold. */
export function foldableSources() {
  return LOCAL_SOURCES.filter(source => docIdForKey(source.key) !== null)
}

const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)

const toMillis = value => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const text = String(value ?? '')
  if (!text) return 0
  const parsed = Date.parse(text)
  return Number.isFinite(parsed) ? parsed : 0
}

function entryOf(row) {
  const entry = { ...row }
  for (const field of DOCUMENT_FIELDS) delete entry[field]
  return entry
}

/** The local value a set of old documents describes for one key, or null when they describe nothing. */
export function valueForRows(source, rows) {
  const live = (rows || []).filter(row => row && row.deleted !== true)
  if (!live.length) return null
  const sorted = [...live].sort((a, b) => toMillis(a.updatedAt) - toMillis(b.updatedAt))
  if (source.kind === 'day-map') {
    const days = {}
    for (const row of sorted) {
      const date = String(row.date || '').slice(0, 10)
      if (date) days[date] = true
    }
    return Object.keys(days).length ? days : null
  }
  if (SINGLE_DOCUMENT_KINDS.includes(source.kind)) {
    const last = sorted[sorted.length - 1]
    if ('value' in last) return last.value
    if ('amount' in last) return last.amount
    return null
  }
  const list = sorted.map(entryOf).filter(entry => Object.keys(entry).length > 0)
  return list.length ? list : null
}

/** Newest old-document time for a key, which is what decides the merge below. */
export function newestRowAt(rows) {
  let newest = 0
  for (const row of rows || []) {
    if (!row || row.deleted === true) continue
    newest = Math.max(newest, toMillis(row.updatedAt))
  }
  return newest
}

function localNewestAt(value) {
  if (Array.isArray(value)) {
    let newest = 0
    for (const entry of value) if (isObject(entry)) newest = Math.max(newest, toMillis(entry.updatedAt))
    return newest
  }
  if (isObject(value)) return toMillis(value.updatedAt)
  return 0
}

/**
 * The fold's whole decision, made before anything is written: for each foldable key, the value that should end up in
 * local storage, and why. Pure, so the merge rule is testable without storage or a network.
 */
export function planFold(rowsByCollection, storage) {
  const sources = foldableSources()
  const planned = []
  const left = []
  for (const source of sources) {
    const rows = (rowsByCollection[source.collection] || []).filter(row => row?.sourceKey === source.key)
    if (!rows.length) continue
    const remoteValue = valueForRows(source, rows)
    if (remoteValue === null) continue
    let local
    try { local = JSON.parse(storage.getItem(source.key) ?? 'null') } catch { local = null }
    const remoteAt = newestRowAt(rows)
    const localAt = localNewestAt(local)
    const merged = mergeValues(source, local, remoteValue, remoteAt, localAt)
    if (merged === undefined) continue
    const unchanged = JSON.stringify(merged) === JSON.stringify(local ?? null)
    if (unchanged) { left.push({ key: source.key, reason: 'already-there', remoteAt, localAt }); continue }
    planned.push({ key: source.key, collection: source.collection, value: merged, remoteAt, localAt })
  }
  return { planned, left }
}

/**
 * What local storage should hold after the fold. Nothing that is already on the device is ever dropped: the account's
 * rows join the local ones, the same row typed on two devices stays one row, and only a single value - a budget limit,
 * a bill, the khatma plan - is decided by time, because one value cannot hold two answers.
 */
export function mergeValues(source, local, remoteValue, remoteAt, localAt) {
  if (local === null || local === undefined) return remoteValue
  if (source.kind === 'day-map') {
    if (!isObject(local) || !isObject(remoteValue)) return remoteValue
    return { ...remoteValue, ...local }
  }
  if (SINGLE_DOCUMENT_KINDS.includes(source.kind)) {
    // One value, so one answer: the newer wins, and the account wins a tie or an unknown time.
    return remoteAt >= localAt ? remoteValue : local
  }
  if (!Array.isArray(local) || !Array.isArray(remoteValue)) return remoteValue
  const out = [...local]
  const seen = new Set(local.map(entry => fingerprintFor(source.collection, entry)))
  for (const entry of remoteValue) {
    const fingerprint = fingerprintFor(source.collection, entry)
    if (seen.has(fingerprint)) continue
    seen.add(fingerprint)
    out.push(entry)
  }
  return out
}

/**
 * Reads, plans and applies. `readLegacy(collection)` returns that collection's documents, or throws. Nothing is
 * written when any read throws or any value cannot be rebuilt: a half-applied fold is the one outcome that would make
 * a user's data appear to move backwards.
 */
export async function foldLegacyIntoLocal({ uid, readLegacy, storage, marker = FOLD_MARKER_KEY, now = Date.now() }) {
  if (!uid || !storage) return { ok: false, reason: 'missing-uid' }
  if (markerOwner(storage, marker) === uid) return { ok: true, skipped: 'already-folded', applied: [], left: [] }

  const rowsByCollection = {}
  const unreadable = []
  for (const collection of LEGACY_COLLECTIONS) {
    try {
      rowsByCollection[collection] = await readLegacy(collection)
    } catch {
      unreadable.push(collection)
    }
  }
  if (unreadable.length) return { ok: false, reason: 'read-failed', unreadable, applied: [], left: [] }

  const { planned, left } = planFold(rowsByCollection, storage)
  for (const item of planned) storage.setItem(item.key, JSON.stringify(item.value))
  storage.setItem(marker, JSON.stringify({ uid, at: now }))
  return {
    ok: true,
    applied: planned.map(item => item.key),
    left,
    read: LEGACY_COLLECTIONS.length,
    at: now,
  }
}

/** Which old collections still hold data the phone's groups cannot carry, so the caller can say so out loud. */
export function keysWithoutGroup() {
  return LOCAL_SOURCES.filter(source => docIdForKey(source.key) === null).map(source => ({
    key: source.key,
    collection: source.collection,
  }))
}

export { SYNC_DOCS, SYNC_KEYS }
