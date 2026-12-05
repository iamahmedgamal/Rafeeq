// One schema for the user's own data, and the rules that move it between a device and the
// account. Nothing here talks to Firestore: this file decides what a document looks like, what
// counts as the same entry twice, and what an import is allowed to do, so all of it is testable
// without a network and the same rules run on every device.
//
// Everything lives under the user. Nothing here is shared with a family group, a household or
// anyone else: sharing is a separate decision the owner makes explicitly, and a sync layer is the
// last place to start making exceptions to it.

import { HEALTH_FEATURES } from './features.js'

export const SYNC_SCHEMA_VERSION = 1

// Collections under users/{uid}. Each is a list of documents, never one blob: two devices adding
// two entries then make two documents and cannot overwrite each other.
export const SYNC_COLLECTIONS = Object.freeze({
  expenses: 'expenses',   // one document per spent amount
  budgets: 'budgets',     // one document per month, single-value settings only
  khatma: 'khatma',       // one document per day read
  family: 'family',       // one document per family record
  meds: 'meds',           // one document per medication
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
  { key: 'rfq_household_budget_history', collection: 'expenses', kind: 'expense-log' },
  { key: 'rfq_transit_expense_log', collection: 'expenses', kind: 'expense-log' },
  { key: 'rfq_trip_logs', collection: 'expenses', kind: 'trip-log' },
  { key: 'rfq_trips', collection: 'expenses', kind: 'trip-log' },
  // budgets: single-value settings, last write wins
  { key: 'rfq_expenses_settings_v1', collection: 'budgets', kind: 'expenses-settings' },
  { key: 'rfq_budget_categories', collection: 'budgets', kind: 'categories' },
  { key: 'rfq_monthly_budget_limit', collection: 'budgets', kind: 'monthly-limit' },
  { key: 'rfq_net_bill', collection: 'budgets', kind: 'bill' },
  { key: 'rfq_mob_bill', collection: 'budgets', kind: 'bill' },
  // khatma: which days were read, and how long the plan is
  { key: 'rfq_khatmah_done', collection: 'khatma', kind: 'day-map' },
  { key: 'rfq_khatmah_days', collection: 'khatma', kind: 'khatma-plan' },
  // family: the members and their health records. Health keys exist only in the build that
  // has health features; the Play bundle must not carry these identifiers at all.
  ...(HEALTH_FEATURES ? [
  { key: 'rfq_fam_members', collection: 'family', kind: 'member-list' },
  { key: 'rfq_fam_growth', collection: 'family', kind: 'record-list' },
  { key: 'rfq_fam_labs', collection: 'family', kind: 'record-list' },
  { key: 'rfq_fam_fevers', collection: 'family', kind: 'record-list' },
  { key: 'rfq_fam_vitals', collection: 'family', kind: 'record-list' },
  { key: 'rfq_fam_self_role', collection: 'family', kind: 'self-role' },
  // meds: the medication list and the grace period of each dose
  { key: 'rfq_fam_meds', collection: 'meds', kind: 'med-list' },
  { key: 'rfq_med_grace_end', collection: 'meds', kind: 'grace' },
  ] : []),
])

// A single-value setting that more than one device can change. Last write wins, and the UI says
// so, so a number never changes under someone without a trace.
export const LAST_WRITE_WINS_KINDS = Object.freeze(['monthly-limit', 'bill', 'categories', 'expenses-settings', 'khatma-plan', 'self-role'])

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

export function fingerprintFor(collection, entry) {
  if (collection === SYNC_COLLECTIONS.expenses) return expenseFingerprint(entry)
  if (collection === SYNC_COLLECTIONS.khatma) return khatmaFingerprint(entry)
  return JSON.stringify([collection, entry?.id || entry?.key || '', money(entry?.amount)])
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

// What an import may write. Local data goes up with its real dates; anything the account already
// holds under the same fingerprint is skipped, and the caller is told how many were skipped and
// why, because a user who is told "skipped 3 duplicates" trusts the import and one who is silently
// missing three expenses does not.
export function planImport(collection, localEntries, remoteEntries) {
  const seen = new Set()
  for (const remote of remoteEntries || []) seen.add(fingerprintFor(collection, remote))
  const toWrite = []
  const skipped = []
  for (const entry of localEntries || []) {
    const fingerprint = fingerprintFor(collection, entry)
    if (seen.has(fingerprint)) {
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
export function collectLocalEntries(storage) {
  const byCollection = {}
  const uploadedKeys = []
  for (const source of LOCAL_SOURCES) {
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
export function planMigration(storage, remoteByCollection = {}) {
  const { byCollection, uploadedKeys } = collectLocalEntries(storage)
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
