// The web side of the account sync, in the shape the phone already writes.
//
// The phone has synced these groups since 20 December 2026: one document per group under
// `users/{uid}/sync/{docId}`, each carrying `{schemaVersion, updatedAt, payload}` where `payload` is a JSON *string*.
// The web has had its own sync (userSync.js) that writes one document per row into `users/{uid}/expenses`,
// `budgets` and `khatma` - a different shape for the same facts, which is how two devices end up showing different
// data for one person. This file is the web's half of the phone's shape, key for key, so a row written here is the row
// the phone reads (Ahmed, 20 Dec 2026).
//
// Nothing here talks to Firestore: it decides what a document's payload looks like and how a downloaded payload is
// written back, so the shape is testable without a network and the same rules run on every device.
//
// The envelope field is `v`, not `schemaVersion`: SyncBackend.kt uploads `"v" to envelope.schemaVersion`, and the
// deployed Firestore rule for this lane requires exactly the keys `v`, `updatedAt`, `payload` with `v == 1`. A document
// written with `schemaVersion` is refused by the rules, so the field name is part of the contract, not a preference.
//
// The payload shapes, copied from SyncPayloads.kt:
//   key/value groups  {"keys": {"<local key>": "<stored string>"}, "keyTimes": {...}, "deletedKeys": {...}}
//   homeOrder         {"order": ["<section id>", ...]}
//   chats             a JSON array of saved conversations, newest fifteen

export const SYNC_SCHEMA_VERSION = 1
export const SYNC_COLLECTION = 'sync'
export const MAX_PAYLOAD_CHARS = 900000
export const MAX_CHATS = 15

/** The marker that says this browser's old per-row documents have been folded into the groups, and for which account. */
export const FOLD_MARKER_KEY = 'rfq_sync_fold_v1'

export function markerOwner(storage, marker = FOLD_MARKER_KEY) {
  const raw = storage?.getItem?.(marker)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') return typeof parsed.uid === 'string' ? parsed.uid : null
  } catch {
    // Written by the first cut of the fold, which stored the uid bare.
    return raw
  }
  return raw
}

export const SYNC_DOCS = Object.freeze({
  EXPENSES: 'expenses',
  GOALS: 'goals',
  SETTINGS: 'settings',
  HOME_ORDER: 'homeOrder',
  WORSHIP: 'worship',
  TRIPS: 'trips',
  CHATS: 'chats',
  // Not user data: the index the engine reads once instead of reading every document.
  META: 'meta',
})

/** The user-data documents, in the order the phone syncs them. META is not one of them. */
export const SYNC_ORDER = Object.freeze([
  SYNC_DOCS.EXPENSES,
  SYNC_DOCS.GOALS,
  SYNC_DOCS.SETTINGS,
  SYNC_DOCS.HOME_ORDER,
  SYNC_DOCS.WORSHIP,
  SYNC_DOCS.TRIPS,
  SYNC_DOCS.CHATS,
])

// Keys per group. The names are the local storage keys both builds already use, so a value written by the web is the
// value the phone reads without a translation table in between.
export const SYNC_KEYS = Object.freeze({
  [SYNC_DOCS.EXPENSES]: Object.freeze([
    'rfq_expenses_v1',
    'rfq_expenses_settings_v1',
    'rfq_expenses_deleted_v1',
    // The budget limit moved to `rfq_budget_limit` (expensesStore.js saves it there and deletes the old key), but this
    // list still named only the old key - so a limit set on a new build stayed on that phone and never travelled, which
    // is the one thing a sync list exists to prevent. Both names are carried: the old one so a device that still holds
    // a pre-migration value syncs it up, the new one so the value it migrates to keeps travelling.
    'rfq_budget_limit',
    'rfq_monthly_budget_limit',
    // The budget alert is a choice about the person (whether this account wants the warning at all), so it travels
    // with the limit it belongs to.
    'rfq_budget_alert',
    // Not here on purpose: `rfq_bill_calc_last` is the scratch input of the bill calculator on one device. Another
    // phone's last bill would print on the home card as if it were this person's reading.
    'rfq_budget_categories',
  ]),
  [SYNC_DOCS.SETTINGS]: Object.freeze([
    'theme',
    'rfq_app_theme',
    'rfq_haptic_level',
    'rfq_notif_prefs',
    'rfq_adhan_sound_v1',
  ]),
  [SYNC_DOCS.WORSHIP]: Object.freeze(['rfq_prayer_log', 'rfq_khatmah_done', 'rfq_khatmah_days']),
  [SYNC_DOCS.TRIPS]: Object.freeze(['rfq_metro_saved']),
})

/** Goals is a prefix group, not a list: the store writes rafeeq_life_goals_v1 plus its tombstones. */
const GOALS_PREFIX = 'rfq_goals'
const GOALS_KEY = 'rafeeq_life_goals_v1'
const GOALS_DELETED_KEY = 'rfq_goals_deleted_v1'

const CHATS_KEY = 'rfq_ai_chats_v1'
const HOME_ORDER_KEY = 'rfq_home_order'

/** Which document a local key belongs to, or null when the key is not synced. */
export function docIdForKey(key) {
  const name = String(key || '')
  for (const docId of SYNC_ORDER) {
    const keys = SYNC_KEYS[docId]
    if (keys && keys.includes(name)) return docId
  }
  if (name === GOALS_KEY || name === GOALS_DELETED_KEY || name.startsWith(GOALS_PREFIX)) return SYNC_DOCS.GOALS
  if (name === CHATS_KEY) return SYNC_DOCS.CHATS
  if (name === HOME_ORDER_KEY) return SYNC_DOCS.HOME_ORDER
  return null
}

const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)

/** Change detection for one key's value: equal text, equal value. Never integrity, only "did this move". */
export function fingerprint(text) {
  const source = String(text ?? '')
  let hash = 0x811c9dc5
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `${source.length}:${hash.toString(16)}`
}

/**
 * The identity of a key/value payload's content, ignoring the sidecars. `keyTimes` carries a fresh timestamp on every
 * build, so a fingerprint over the whole payload would say "changed" on every pass and upload forever.
 */
export function payloadFingerprint(payload) {
  let root
  try { root = JSON.parse(String(payload || '')) } catch { return fingerprint(payload) }
  if (!isObject(root) || !isObject(root.keys)) return fingerprint(payload)
  const keys = Object.keys(root.keys).sort()
  return fingerprint(keys.map(key => `${key}\u0000${root.keys[key]}`).join('\u0001'))
}

/** What a payload says each key holds, and when it changed: the snapshot a later write compares against. */
export function snapshotOf(payload) {
  let root
  try { root = JSON.parse(String(payload || '')) } catch { return {} }
  if (!isObject(root) || !isObject(root.keys)) return {}
  const times = isObject(root.keyTimes) ? root.keyTimes : {}
  const out = {}
  for (const [key, value] of Object.entries(root.keys)) {
    if (typeof value !== 'string') continue
    out[key] = { sha: fingerprint(value), at: Number(times[key]) || 0 }
  }
  return out
}

function goalsKeys(storage) {
  const keys = [GOALS_KEY, GOALS_DELETED_KEY]
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key && key.startsWith(GOALS_PREFIX) && !keys.includes(key)) keys.push(key)
  }
  return keys
}

function keysPayload(storage, keys, { snapshot = null, now = Date.now() } = {}) {
  const present = {}
  for (const key of keys) {
    const value = storage.getItem(key)
    if (value === null || value === undefined) continue
    present[key] = String(value)
  }
  if (!Object.keys(present).length) return null
  const payload = { keys: present }
  if (!isObject(snapshot)) return JSON.stringify(payload)
  // Two sidecars the phone already writes, so both builds say the same thing about the same document:
  //   keyTimes    - when each key last changed, carried forward for keys that did not
  //   deletedKeys - a key this device had at the last sync and does not have now. A device that has never seen a key
  //                 cannot produce a tombstone for it, which is why a first sync never deletes anything.
  const keyTimes = {}
  const deletedKeys = {}
  for (const [key, value] of Object.entries(present)) {
    const before = snapshot[key]
    keyTimes[key] = before && before.sha === fingerprint(value) ? Number(before.at) || 0 : now
  }
  for (const [key, before] of Object.entries(snapshot)) {
    if (key in present) continue
    deletedKeys[key] = now
    if (Number(before?.at)) keyTimes[key] = Number(before.at)
  }
  payload.keyTimes = keyTimes
  if (Object.keys(deletedKeys).length) payload.deletedKeys = deletedKeys
  return JSON.stringify(payload)
}

/** The newest conversations, in the stored shape. Both directions go through this. */
function newestChats(text) {
  let rows
  try { rows = JSON.parse(String(text || '')) } catch { return null }
  if (!Array.isArray(rows)) return null
  const at = row => {
    const n = Number(isObject(row) ? row.updatedAt : 0)
    return Number.isFinite(n) ? n : 0
  }
  return JSON.stringify([...rows].sort((a, b) => at(b) - at(a)).slice(0, MAX_CHATS))
}

/**
 * The payload for a document from local storage, or null when the group is empty (nothing to upload, and nothing for a
 * download to overwrite).
 */
export function buildPayload(docId, storage = globalThis.localStorage, { snapshot = null, now = Date.now() } = {}) {
  if (!storage) return null
  switch (docId) {
    case SYNC_DOCS.HOME_ORDER: {
      let order = null
      try { order = JSON.parse(storage.getItem(HOME_ORDER_KEY) || 'null') } catch { order = null }
      if (!Array.isArray(order)) return null
      const clean = order.filter(id => typeof id === 'string')
      if (clean.length !== order.length) return null
      return JSON.stringify({ order: clean })
    }
    case SYNC_DOCS.CHATS: {
      const text = storage.getItem(CHATS_KEY)
      return text === null ? null : newestChats(text)
    }
    case SYNC_DOCS.GOALS:
      return keysPayload(storage, goalsKeys(storage), { snapshot, now })
    case SYNC_DOCS.EXPENSES:
    case SYNC_DOCS.SETTINGS:
    case SYNC_DOCS.WORSHIP:
    case SYNC_DOCS.TRIPS:
      return keysPayload(storage, SYNC_KEYS[docId], { snapshot, now })
    default:
      return null
  }
}

/**
 * Writes a downloaded payload into local storage. Returns false when the payload is not the shape `buildPayload` writes,
 * in which case nothing was changed: a half-applied download would leave the group newer in shape and older in content.
 */
export function applyPayload(docId, payload, storage = globalThis.localStorage, { times = null } = {}) {
  if (!storage || typeof payload !== 'string') return false
  let root
  try { root = JSON.parse(payload) } catch { return false }
  if (docId === SYNC_DOCS.HOME_ORDER) {
    if (!isObject(root) || !Array.isArray(root.order)) return false
    const order = root.order.map(id => (typeof id === 'string' ? id : null))
    if (order.some(id => id === null)) return false
    storage.setItem(HOME_ORDER_KEY, JSON.stringify(order))
    return true
  }
  if (docId === SYNC_DOCS.CHATS) {
    const trimmed = newestChats(payload)
    if (trimmed === null) return false
    storage.setItem(CHATS_KEY, trimmed)
    return true
  }
  if (!SYNC_ORDER.includes(docId)) return false
  if (!isObject(root) || !isObject(root.keys)) return false
  const entries = []
  for (const [key, value] of Object.entries(root.keys)) {
    if (typeof value !== 'string') return false
    const owner = docIdForKey(key)
    // settings carries keys no build lists by name yet - `papers` and `inbox` arrived that way on 20 Dec. A key that
    // belongs to a *different* group is still refused: that is a payload filed under the wrong document.
    if (owner !== docId && !(docId === SYNC_DOCS.SETTINGS && owner === null)) return false
    entries.push([key, value])
  }
  const deleted = isObject(root.deletedKeys) ? Object.keys(root.deletedKeys) : []
  for (const key of deleted) {
    if (docIdForKey(key) !== docId) return false
    if (entries.some(([k]) => k === key)) return false
  }
  for (const [key, value] of entries) storage.setItem(key, value)
  const tombstoneTimes = isObject(root.deletedKeys) ? root.deletedKeys : {}
  for (const key of deleted) {
    // The account deleted the key, but this device changed it after that: the newer value stays, and the next write
    // carries it back with a time later than the tombstone.
    const localAt = Number(times?.[key]) || 0
    const deletedAt = Number(tombstoneTimes[key]) || 0
    if (localAt > deletedAt) continue
    storage.removeItem(key)
  }
  return true
}

/**
 * Merging what this device would write into what the account already holds.
 *
 * `payload` is one string in one document, and the phone and the web both write that document. A build that uploads its
 * own payload as-is deletes every key the other side wrote and never told it about, silently. So every write is a
 * read-modify-write: keys only the account has are kept, keys this device changed win, and a write is never attempted
 * when the read failed (main, 20 Dec 2026).
 */
export function mergePayload(docId, localPayload, remotePayload) {
  if (remotePayload === null || remotePayload === undefined) return localPayload
  if (docId === SYNC_DOCS.HOME_ORDER) {
    // One ordered list is one value: the device that is writing is the device whose order the person just changed.
    return localPayload
  }
  if (docId === SYNC_DOCS.CHATS) {
    let mine, theirs
    try { mine = JSON.parse(localPayload) } catch { return localPayload }
    try { theirs = JSON.parse(remotePayload) } catch { return localPayload }
    if (!Array.isArray(mine) || !Array.isArray(theirs)) return localPayload
    const byId = new Map()
    for (const chat of theirs) if (chat && typeof chat === 'object') byId.set(String(chat.id ?? ''), chat)
    for (const chat of mine) if (chat && typeof chat === 'object') byId.set(String(chat.id ?? ''), chat)
    return newestChats(JSON.stringify([...byId.values()]))
  }
  let mine, theirs
  try { mine = JSON.parse(localPayload) } catch { return localPayload }
  try { theirs = JSON.parse(remotePayload) } catch { return localPayload }
  if (!isObject(mine) || !isObject(mine.keys)) return localPayload
  const merged = isObject(theirs) && isObject(theirs.keys) ? { ...theirs.keys } : {}
  for (const [key, value] of Object.entries(mine.keys)) merged[key] = value
  const out = { keys: merged }
  // Sidecars travel with the keys they describe: the phone merges item by item from these, and dropping them would
  // turn every merge on the other side into last-write-wins for the whole list.
  const keyTimes = { ...(isObject(theirs?.keyTimes) ? theirs.keyTimes : {}), ...(isObject(mine.keyTimes) ? mine.keyTimes : {}) }
  const deletedKeys = { ...(isObject(theirs?.deletedKeys) ? theirs.deletedKeys : {}), ...(isObject(mine.deletedKeys) ? mine.deletedKeys : {}) }
  // A tombstone decides only against a value that is not newer than it. If the other side changed the key after the
  // delete, the value wins and the tombstone is dropped; if the delete is the later event, the key goes.
  for (const [key, at] of Object.entries(deletedKeys)) {
    const time = Number(keyTimes[key]) || 0
    if (time > Number(at)) {
      delete deletedKeys[key]
      continue
    }
    delete merged[key]
    keyTimes[key] = Number(at)
  }
  out.keys = merged
  if (Object.keys(keyTimes).length) out.keyTimes = keyTimes
  if (Object.keys(deletedKeys).length) out.deletedKeys = deletedKeys
  return JSON.stringify(out)
}

/** The envelope a document carries. `payload` is a string, never a nested map: the stores round-trip their raw values. */
export function makeEnvelope(payload, updatedAt = Date.now()) {
  return { v: SYNC_SCHEMA_VERSION, updatedAt, payload }
}

/** Reads an envelope, or null when the document is not one this build understands. */
export function readEnvelope(data) {
  if (!isObject(data)) return null
  if (Number(data.v) !== SYNC_SCHEMA_VERSION) return null
  if (typeof data.payload !== 'string') return null
  const updatedAt = Number(data.updatedAt)
  if (!Number.isFinite(updatedAt)) return null
  if (data.payload.length > MAX_PAYLOAD_CHARS) return null
  return { v: SYNC_SCHEMA_VERSION, updatedAt, payload: data.payload }
}

/**
 * The `meta` index is an envelope like every other document: `{v, updatedAt, payload}`, where the payload string is the
 * map of document id to epoch millis. The deployed rule for this lane requires those three keys, so an index written as
 * a bare map is refused and the index never lands; keeping it an envelope needs no rule change and no special case in
 * either build (main, 20 Dec 2026).
 */
export function readMetaDoc(envelope) {
  const parsed = readEnvelope(envelope)
  if (!parsed) return null
  let map
  try { map = JSON.parse(parsed.payload) } catch { return null }
  return readMetaMap(map)
}

function readMetaMap(data) {
  if (!isObject(data)) return null
  const times = {}
  for (const docId of SYNC_ORDER) {
    const value = Number(data[docId])
    if (Number.isFinite(value) && value > 0) times[docId] = value
  }
  return times
}

/** The index document for a set of stamps: one envelope, one write per pass, exactly like the phone. */
export function makeMetaEnvelope(stamps, now = Date.now()) {
  const clean = {}
  for (const docId of SYNC_ORDER) {
    const value = Number(stamps?.[docId])
    if (Number.isFinite(value) && value > 0) clean[docId] = value
  }
  return makeEnvelope(JSON.stringify(clean), now)
}
