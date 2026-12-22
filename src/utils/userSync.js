// One schema for the user's own data, and the rules that move it between a device and the
// account. Nothing here talks to Firestore: this file decides what a document looks like, what
// counts as the same entry twice, and what an import is allowed to do, so all of it is testable
// without a network and the same rules run on every device.
//
// Everything lives under the user. Nothing here is shared with a family group, a household or
// anyone else: sharing is a separate decision the owner makes explicitly, and a sync layer is the
// last place to start making exceptions to it.


import { docIdForKey, markerOwner } from './syncShape.js'

export const SYNC_SCHEMA_VERSION = 1

// Collections under users/{uid}. Each is a list of documents, never one blob: two devices adding
// two entries then make two documents and cannot overwrite each other.
export const SYNC_COLLECTIONS = Object.freeze({
  expenses: 'expenses',   // one document per spent amount
  budgets: 'budgets',     // one document per month, single-value settings only
  khatma: 'khatma',       // one document per day read
  // family/meds («بيتك», cancelled in both variants 2026-12-13) are deliberately
  // absent: no local source writes them, and reading them every sync only
  // resurrects counts of a removed section. Old remote docs stay untouched
  // until account deletion removes them.
})

// The local keys that hold user data today. Each entry says where the value goes.
//
// The list is the same set the encrypted phone-to-phone backup already moves (dataBackup.js,
// BACKUP_KEYS) plus the budget, transit and khatma keys that predate it: if a record is worth
// carrying to a new phone by hand, it is worth carrying to a new phone by signing in, and anything
// that list does not contain is not user data. Theme, permissions, notification prefs, search
// history, caches, the vault blob and the PIN stay on the device and are never uploaded.
export const LOCAL_SOURCES = Object.freeze([
  // expenses: the manual log and everything that feeds the budget totals
  { key: 'rfq_expenses_v1', collection: 'expenses', kind: 'expense-log' },
  // Two of these are not expense-shaped: a month's budget history and a transit trip carry none of
  // date/amount/category/note. They were declared as expense-log, which made every entry in them
  // fingerprint to the same empty string and collapse to a single document on upload. They keep
  // their own kind now, and every shape without the tuned rule is identified by its own content.
  { key: 'rfq_household_budget_history', collection: 'expenses', kind: 'month-log' },
  { key: 'rfq_transit_expense_log', collection: 'expenses', kind: 'transit-log' },
  { key: 'rfq_trip_logs', collection: 'expenses', kind: 'trip-log' },
  // «مشاويري» is a basket of errands the owner is about to do, and it belongs on the account: open
  // the app on another phone and his errands are there. What it needs, and did not have, is a delete
  // that travels. Removing a row is nothing more than dropping it out of the array, so with no
  // tombstone the account kept its copy and the next restore merged it back: an item removed on this
  // phone reappeared on the next update, and the app looked like it was putting errands in the basket
  // by itself. Both delete paths in App.jsx now write a tombstone, and basketAdoption.js handles the
  // one-time cleanup of the rows deleted before tombstones existed.
  { key: 'rfq_trips', collection: 'expenses', kind: 'trip-log' },
  // budgets: single-value settings, last write wins
  { key: 'rfq_expenses_settings_v1', collection: 'budgets', kind: 'expenses-settings' },
  { key: 'rfq_budget_categories', collection: 'budgets', kind: 'categories' },
  // The limit is saved under `rfq_budget_limit`; the old name stays listed so a device that has not migrated yet still
  // sends its value. See SYNC_KEYS in syncShape.js for why both travel and why `rfq_bill_calc_last` does not.
  { key: 'rfq_budget_limit', collection: 'budgets', kind: 'monthly-limit' },
  { key: 'rfq_monthly_budget_limit', collection: 'budgets', kind: 'monthly-limit' },
  { key: 'rfq_budget_alert', collection: 'budgets', kind: 'budget-alert' },
  { key: 'rfq_net_bill', collection: 'budgets', kind: 'bill' },
  { key: 'rfq_mob_bill', collection: 'budgets', kind: 'bill' },
  // khatma: which days were read, and how long the plan is
  { key: 'rfq_khatmah_done', collection: 'khatma', kind: 'day-map' },
  { key: 'rfq_khatmah_days', collection: 'khatma', kind: 'khatma-plan' },
  // The one notification setting that belongs to the account: which adhan this person hears. Notification prefs
  // stay on the device on purpose (times, quiet hours and tones are about this phone), but the adhan is a choice
  // about the person, and hearing nothing after a reinstall is the kind of loss nobody reports. Only the chosen
  // id travels: {sound, perPrayer}, nothing else.
  { key: 'rfq_adhan_sound_v1', collection: 'budgets', kind: 'adhan-sound' },
])

// A single-value setting that more than one device can change. Last write wins, and the UI says
// so, so a number never changes under someone without a trace.
export const LAST_WRITE_WINS_KINDS = Object.freeze(['monthly-limit', 'bill', 'categories', 'expenses-settings', 'khatma-plan', 'self-role', 'adhan-sound', 'budget-alert'])

const money = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

// What makes two entries the same expense. Deliberately not the document id, because the same
// expense entered on two devices before either synced gets two ids and is still one expense.
export function expenseFingerprint(entry) {
  const date = String(entry?.date || '').slice(0, 10)
  const amount = money(entry?.amount).toFixed(2)
  const category = String(entry?.category || '').trim().toLowerCase()
  const note = String(entry?.note || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return [date, amount, category, note].join('|')
}

// The same day twice is one day: khatma is a fact about a date, not an event that can repeat.
export function khatmaFingerprint(entry) {
  return String(entry?.date || '').slice(0, 10)
}

// Fields that belong to the account rather than to the record. They are left out of a fingerprint
// and out of anything rebuilt from a document.
export const DOCUMENT_FIELDS = Object.freeze([
  'owner', 'collection', 'updatedAt', 'deviceId', 'origin', 'deleted', 'sourceKey', 'documentId',
])

// Fields a fingerprint must never see: the account's own, plus the three that identify or date a
// record without saying what it is. Two devices that typed the same entry carry different ids and
// different creation times and are still one entry.
const NOT_IDENTITY = Object.freeze([...DOCUMENT_FIELDS, 'id', 'key', 'createdAt'])

// Kinds that hold one value per local key, not a list of records. Their document id is the key, so
// two keys that share a collection cannot land on the same document: rfq_net_bill and rfq_mob_bill
// both used to become budgets_bill, and the mobile bill was overwritten by the net bill.
export const SINGLE_DOCUMENT_KINDS = Object.freeze([
  'expenses-settings', 'categories', 'monthly-limit', 'bill', 'khatma-plan', 'self-role', 'grace', 'adhan-sound',
])

// The local keys a collection's documents belong to. One collection can hold several (expenses
// carries the manual log, the monthly history and the transit log), so the key a document names
// decides, and the first key of the collection is only the fallback for a document that names none.
export function sourcesForCollection(collection) {
  return LOCAL_SOURCES.filter((source) => source.collection === collection)
}

// A key that has a group in the phone's lane belongs to exactly one place. Once this browser has folded its old
// documents for this account, the key is written and restored only through users/{uid}/sync - never again through
// users/{uid}/expenses|budgets|khatma, which keep only the keys with no group (main, 20 Dec 2026).
export function movedToGroup(key, uid, storage = globalThis.localStorage) {
  if (!key || docIdForKey(key) === null) return false
  if (!uid) return false
  try { return markerOwner(storage) === uid } catch { return false }
}

export function sourceForDocument(collection, entry, { uid = null, storage = globalThis.localStorage } = {}) {
  const sources = sourcesForCollection(collection)
  const named = sources.find((source) => source.key === entry?.sourceKey)
  if (named) return movedToGroup(named.key, uid, storage) ? null : named
  // A document that names a key this build does not carry is not the same thing as a document that
  // names nothing. Folding it into the collection's first key would restore it into a list it never
  // belonged to (a basket row arriving as an expense nobody typed). It gets no source, so the
  // restore counts it as skipped and leaves it on the account.
  if (entry?.sourceKey) return null
  const fallback = sources[0] || null
  if (fallback && movedToGroup(fallback.key, uid, storage)) return null
  return fallback
}

// A stable text for whatever an entry holds, whatever shape it is: keys sorted, strings trimmed and
// inner whitespace collapsed, numbers rounded to cents. This is what gives a shape nobody wrote a
// rule for an identity of its own instead of an empty one.
const canonical = (value) => {
  if (value === undefined) return ''
  if (value === null) return 'null'
  if (typeof value === 'number') return Number.isFinite(value) ? String(Math.round(value * 100) / 100) : '0'
  if (typeof value === 'string') return JSON.stringify(value.trim().replace(/\s+/g, ' '))
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (typeof value === 'object') {
    const keys = Object.keys(value).filter((key) => !NOT_IDENTITY.includes(key) && value[key] !== undefined).sort()
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`
  }
  return JSON.stringify(String(value))
}

// The identity of a record whose shape has no rule of its own: its own content, under its own local
// key. Two entries that differ in any field are two records; two that agree on every field are one,
// which is what "the same entry typed on two devices" means.
export function contentFingerprint(collection, entry) {
  const source = sourceForDocument(collection, entry)
  return `${collection}|${source?.key || ''}|${canonical(entry)}`
}

// What makes two entries the same, by shape rather than by collection. An expense keeps the tuned
// rule (an amount written 45 or 45.00 is one expense); a khatma day is a fact about a date; every
// other shape, including the ones added later, is identified by its own content.
const looksLikeExpense = (entry) => Boolean(String(entry?.date || '').trim()) && Number.isFinite(Number(entry?.amount))

export function fingerprintFor(collection, entry) {
  if (collection === SYNC_COLLECTIONS.expenses) {
    const source = sourceForDocument(collection, entry)
    // The tuned rule belongs to the manual expense log and to documents written before a key was
    // named, and only to entries that actually carry a day and an amount. Everything else in this
    // collection (a month's history, a transit trip, a saved trip) is identified by its content, and
    // before this it was identified by an empty string.
    const expenseShaped = entry?.sourceKey ? source?.kind === 'expense-log' : true
    if (expenseShaped && looksLikeExpense(entry)) return expenseFingerprint(entry)
  }
  if (collection === SYNC_COLLECTIONS.khatma) return khatmaFingerprint(entry)
  return contentFingerprint(collection, entry)
}

// The document id an entry lives at, decided here so the planner can recognise a remote document by
// id as well as by fingerprint - a tombstone for an entry that was never uploaded carries no fields
// to fingerprint. The store's syncDocumentId delegates to this, so there is one answer.
const fnv1a = (text) => {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

const sanitizeId = (value) => String(value).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120)

// An id written by a screen that had none to give ("undefined") is treated as no id, so it cannot
// upload as expenses_undefined and collide with every other such entry.
const usableLocalId = (value) => {
  const text = String(value ?? '').trim()
  return text && text !== 'undefined' && text !== 'null' && text !== 'NaN' ? text : ''
}

// The document id a single-value source lives at, for a caller that holds the source rather than an
// entry: a setting's document id is its local key, while the entry it travels as carries the kind.
export function documentIdForSource(collection, source) {
  return `${collection}_${sanitizeId(source?.key || '')}`
}

export function documentIdFor(collection, entry) {
  const local = usableLocalId(entry?.id) || usableLocalId(entry?.k)
  if (local) return `${collection}_${sanitizeId(local)}`
  // A setting is one document per local key, so two keys in one collection stay two documents.
  const source = sourceForDocument(collection, entry)
  if (source && SINGLE_DOCUMENT_KINDS.includes(source.kind)) return documentIdForSource(collection, source)
  const legacyKey = usableLocalId(entry?.key)
  if (legacyKey) return `${collection}_${sanitizeId(legacyKey)}`
  // Everything else is one document per record, keyed by what the record is.
  return `${collection}_fp_${fnv1a(fingerprintFor(collection, entry))}`
}

// An entry as it is written to the account. updatedAt is set on every change; createdAt is set
// once. A delete is a document with deleted:true, never an absent document, so a device that
// still holds the entry learns it was deleted instead of uploading it again.
export function toDocument(collection, entry, { uid, deviceId, now, origin = 'app' } = {}) {
  const at = now || new Date().toISOString()
  return {
    ...entry,
    owner: uid || null,
    collection,
    createdAt: entry?.createdAt || at,
    updatedAt: at,
    deviceId: deviceId || '',
    origin: entry?.origin || origin,
    deleted: entry?.deleted === true,
  }
}

// A Firestore document has a hard ceiling of 1 MiB and a commit request carries about 10 MiB, so a
// record is measured before it is written and a batch is closed before it grows past what one commit
// can carry. Without this, one lab result with a phone photo in it is refused by the server, the whole
// batch fails with it, and because a failed run never marks the day the app retries and fails forever.
export const MAX_DOCUMENT_BYTES = 1000000
export const MAX_BATCH_BYTES = 8000000

// Fields that are worth keeping on the device when a record is too big to travel: a photo is the
// difference between a record that syncs and a record that never does.
export const DEVICE_ONLY_FIELDS = Object.freeze(['photo'])

const encoder = () => (typeof TextEncoder === 'function' ? new TextEncoder() : null)

// Bytes, not characters: an Arabic name is two bytes a letter, and the server counts bytes.
export function documentBytes(document) {
  const json = JSON.stringify(document)
  const enc = encoder()
  if (enc) return enc.encode(json).length
  return unescape(encodeURIComponent(json)).length
}

// The document to send, and what had to stay behind to make it fit. A record too large even after
// the heavy fields are gone is reported rather than sent, so one oversized record can never take a
// batch down with it.
export function planDocument(collection, entry, context) {
  const document = toDocument(collection, entry, context)
  if (documentBytes(document) <= MAX_DOCUMENT_BYTES) return { document, dropped: [] }
  const trimmed = { ...document }
  const dropped = []
  for (const field of DEVICE_ONLY_FIELDS) {
    if (trimmed[field] === undefined) continue
    delete trimmed[field]
    dropped.push(field)
    if (documentBytes(trimmed) <= MAX_DOCUMENT_BYTES) return { document: trimmed, dropped }
  }
  return { document: trimmed, dropped, tooLarge: documentBytes(trimmed) > MAX_DOCUMENT_BYTES }
}

// What a screen says when something had to stay on the phone. One line, plain Egyptian, no
// Arabic-Indic digits, and nothing at all when nothing was left behind.
export function sizeLimitLine(trimmed = []) {
  const photos = (trimmed || []).filter((item) => (item?.dropped || []).includes('photo')).length
  if (!photos) return null
  if (photos === 1) return 'نتيجة معمل اترفعت من غير الصورة، والصورة فضلت على التليفون.'
  return `${photos} نتائج معمل اترفعت من غير صور، والصور فضلت على التليفون.`
}

// What an import may write. Local data goes up with its real dates; anything the account already
// holds under the same fingerprint is skipped, and the caller is told how many were skipped and
// why, because a user who is told "skipped 3 duplicates" trusts the import and one who is silently
// missing three expenses does not.
export function planImport(collection, localEntries, remoteEntries) {
  const seen = new Set()
  const seenDocuments = new Set()
  for (const remote of remoteEntries || []) {
    seen.add(fingerprintFor(collection, remote))
    if (remote?.documentId) seenDocuments.add(remote.documentId)
  }
  const toWrite = []
  const skipped = []
  for (const entry of localEntries || []) {
    const fingerprint = fingerprintFor(collection, entry)
    // A tombstone for an entry that was never uploaded carries no fields to fingerprint, so the
    // document id is the only thing that can recognise it. Without this the device that still holds
    // the entry plans the same upload on every run, forever.
    if (seen.has(fingerprint) || seenDocuments.has(documentIdFor(collection, entry))) {
      skipped.push({ entry, reason: 'already-on-account' })
      continue
    }
    seen.add(fingerprint)
    toWrite.push(entry)
  }
  return { toWrite, skipped, skippedCount: skipped.length }
}

// Merging what the account holds with what this device holds, for display. A tombstone wins over
// a live copy of the same entry, so a delete made on one device is not undone by the other.
export function mergeForDisplay(collection, remoteEntries, localEntries) {
  const byFingerprint = new Map()
  for (const entry of localEntries || []) byFingerprint.set(fingerprintFor(collection, entry), entry)
  for (const entry of remoteEntries || []) {
    const fingerprint = fingerprintFor(collection, entry)
    const local = byFingerprint.get(fingerprint)
    if (!local) { byFingerprint.set(fingerprint, entry); continue }
    const remoteAt = String(entry?.updatedAt || '')
    const localAt = String(local?.updatedAt || '')
    byFingerprint.set(fingerprint, remoteAt >= localAt ? entry : local)
  }
  return [...byFingerprint.values()].filter((entry) => entry?.deleted !== true)
}

// Reading what is on this device today. The storage object is passed in so this runs in a test
// without a browser, and the value shapes are read tolerantly because they grew one feature at a
// time: an array is a list of entries, an object keyed by date is one entry per day, and a bare
// number or string is one single-value entry.
const parse = (raw) => {
  if (raw == null) return undefined
  if (typeof raw !== 'string') return raw
  try { return JSON.parse(raw) } catch { return raw }
}

const isDateKeyedMap = (value) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length > 0 && Object.keys(value).every((key) => /^\d{4}-\d{2}-\d{2}$/.test(key))

function entriesFor(source, value) {
  if (value == null) return []
  if (source.kind === 'day-map' || isDateKeyedMap(value)) {
    return Object.entries(value).filter(([, done]) => done).map(([date]) => ({ date }))
  }
  if (Array.isArray(value)) {
    return value.map((entry) => (entry && typeof entry === 'object' ? { ...entry } : { value: entry }))
  }
  if (typeof value === 'object') return [{ key: source.kind, value }]
  return [{ key: source.kind, amount: typeof value === 'number' ? value : undefined, value }]
}

// What would be uploaded if this device signed in right now. Nothing is written here: this is the
// plan the caller acts on, and the count of what stays on the device is part of the answer so the
// boundary is visible rather than implied.
export function collectLocalEntries(storage, { uid = null } = {}) {
  const byCollection = {}
  const uploadedKeys = []
  for (const source of LOCAL_SOURCES) {
    if (movedToGroup(source.key, uid, storage)) continue
    const raw = storage?.getItem ? storage.getItem(source.key) : undefined
    if (raw == null) continue
    const entries = entriesFor(source, parse(raw))
    if (!entries.length) continue
    byCollection[source.collection] = byCollection[source.collection] || []
    for (const entry of entries) byCollection[source.collection].push({ ...entry, sourceKey: source.key })
    uploadedKeys.push(source.key)
  }
  return { byCollection, uploadedKeys }
}

// The whole first-sign-in plan: what goes up per collection, and what is deliberately left behind.
export function planMigration(storage, remoteByCollection = {}, { uid = null } = {}) {
  const { byCollection, uploadedKeys } = collectLocalEntries(storage, { uid })
  const plans = {}
  let toWriteCount = 0
  let skippedCount = 0
  for (const [collection, entries] of Object.entries(byCollection)) {
    const plan = planImport(collection, entries, remoteByCollection[collection] || [])
    plans[collection] = plan
    toWriteCount += plan.toWrite.length
    skippedCount += plan.skippedCount
  }
  const uploaded = new Set(uploadedKeys)
  const deviceOnlyKeys = LOCAL_SOURCES.filter((source) => !uploaded.has(source.key)).map((source) => source.key)
  return { plans, toWriteCount, skippedCount, uploadedKeys, deviceOnlyKeys }
}

