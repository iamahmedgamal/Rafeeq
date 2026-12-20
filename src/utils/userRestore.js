// The direction the app was missing. userSyncStore.js reads the account and userSync.js decides what
// a document means; this file puts what the account holds back into the local keys the screens read,
// so signing in on a new phone brings the records back instead of leaving them on the server.
//
// Three rules, and they are the whole design:
//
//   1. A restore never destroys local data. A key this device already holds is merged with what came
//      down, never replaced by it, so a device that was used offline before signing in does not lose
//      what was typed into it.
//   2. A tombstone is not a record. A deleted entry does not come back, and because the fingerprint of
//      a tombstone equals the fingerprint of the entry it replaced, the upload plan already skips the
//      local copy instead of pushing it up again.
//   3. A single-value setting already on this device wins on the first pull. Two devices that both
//      changed it cannot be ordered from a value alone, and the device that opens last is the one
//      whose upload wins, so nothing changes under someone without a trace.
//
// Nothing here talks to a network and nothing here draws anything: storage is passed in, so the
// tests run in node against a plain object and the same code runs on every device.

import { arabicCount, MED_COUNT, EXPENSE_COUNT, FAMILY_RECORD_COUNT, KHATMA_DAY_COUNT } from './arabicCount.js'
import {
  LOCAL_SOURCES, LAST_WRITE_WINS_KINDS, DOCUMENT_FIELDS, fingerprintFor,
  sourcesForCollection, sourceForDocument,
  documentIdForSource, documentIdFor,
  SINGLE_DOCUMENT_KINDS,
} from './userSync.js'

const parse = (raw) => {
  if (raw == null) return undefined
  if (typeof raw !== 'string') return raw
  try { return JSON.parse(raw) } catch { return raw }
}

const readLocal = (storage, key) => {
  try { return parse(storage?.getItem?.(key)) } catch { return undefined }
}

const writeLocal = (storage, key, value) => {
  try {
    if (typeof storage?.setItem !== 'function') return false
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch { return false }
}

const has = (value) => value !== undefined && value !== null

// The local keys a collection's documents come back into. One collection can hold more than one key
// (expenses carries the manual log, the monthly history and the transit log), so the key a document
// names decides, and the first key of the collection is only the fallback for a document that names
// none.
// A setting one device can change for the other: it never merges, it is kept or replaced whole.
export function isSingleValueSource(source) {
  return LAST_WRITE_WINS_KINDS.includes(source?.kind)
}

// Document ids the sync layer made up for a record that has no id of its own. Writing one back would
// hand a local entry an id no device can ever find again, so they are removed on the way down.
// A trip is keyed by k, so its document id is the collection plus k, cleaned the way the id builder
// cleans it: a real k is svc_12:v_3 and its document id is svc_12_v_3. That id is not part of the
// record, so writing it back would give the trip an id the app never gave it.
const asIdPart = (value) => String(value).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120)

const syntheticId = (collection, id, source, entry) => {
  const value = String(id || '')
  if (new RegExp(`^${collection}_fp_[0-9a-f]{8}$`).test(value)) return true
  if (!value.startsWith(`${collection}_`)) return false
  const tail = value.slice(collection.length + 1)
  if (tail === source?.key || tail === source?.kind) return true
  if (entry?.key && tail === String(entry.key)) return true
  return Boolean(entry?.k) && tail === asIdPart(entry.k)
}

export function stripDocumentFields(collection, entry, source) {
  if (!entry || typeof entry !== 'object') return entry
  const clean = {}
  for (const [key, value] of Object.entries(entry)) {
    if (DOCUMENT_FIELDS.includes(key)) continue
    if (key === 'id' && syntheticId(collection, value, source, entry)) continue
    // createdAt is the one field both sides use. An expense carries its own as a millisecond number
    // (expensesStore.makeExpense) and must keep it; the sync layer writes an ISO string for records
    // that have none, and that one is not part of the record.
    if (key === 'createdAt' && typeof value === 'string') continue
    if (value === undefined) continue
    clean[key] = value
  }
  return clean
}

const unwrapEntry = (entry) => {
  if (!entry || typeof entry !== 'object') return entry
  const keys = Object.keys(entry)
  if (keys.length === 1 && 'value' in entry) return entry.value
  if (keys.length === 1 && 'amount' in entry) return entry.amount
  return entry
}

// The value a local key should hold, rebuilt from the documents that belong to it. The shapes are
// the ones entriesFor() reads, so a value that goes up comes back down the way it left: an array
// stays an array, a single setting stays one value, and a day-map stays an object keyed by date.
export function valueForSource(source, documents) {
  // An account that synced under the old code holds documents at ids that no longer exist: the bill
  // and the monthly limit changed document id, and nothing writes to the old one again. Those are a
  // fallback, not a competitor: when a document sits at the key's current id it wins and the old one
  // is ignored, so a stale bill can never overwrite the live one. With no current document the old
  // one still restores, which is the account that only ever synced under the old code.
  const expected = SINGLE_DOCUMENT_KINDS.includes(source.kind) ? documentIdForSource(source.collection, source) : ''
  const current = expected ? (documents || []).filter((document) => document?.documentId === expected) : []
  const chosen = current.length ? current : (documents || [])
  const list = chosen.map((document) => stripDocumentFields(source.collection, document, source))
  if (!list.length) return undefined
  if (source.kind === 'day-map') {
    const days = {}
    for (const entry of list) {
      const date = String(entry?.date || '').slice(0, 10)
      if (date) days[date] = true
    }
    return days
  }
  if (list.length === 1) {
    const only = list[0]
    const keys = Object.keys(only)
    // A single setting travels as { key: <kind>, amount, value }; the kind is what makes it one value
    // rather than a list of one. The check needs every other field to be one of those three, so a
    // record that happens to carry a `key` field is still a record.
    const scalar = keys.every((key) => key === 'key' || key === 'amount' || key === 'value')
    if (scalar && only.key === source.kind) return 'value' in only ? only.value : only.amount
    if (keys.length === 1 && 'value' in only) return only.value
    if (keys.length === 1 && 'amount' in only) return only.amount
  }
  return list.map(unwrapEntry)
}

// What a restore would write, and what it deliberately would not. Pure: storage is only read here,
// so a caller can show the plan, a test can check it, and nothing lands until applyRestore() runs.
export function planRestore(remoteByCollection = {}, storage, { uid = null } = {}) {
  const writes = []
  const restoredByCollection = {}
  const createdKeys = []
  const mergedKeys = []
  const keptLocalKeys = []
  let skippedCount = 0

  const bump = (collection, by) => {
    if (by > 0) restoredByCollection[collection] = (restoredByCollection[collection] || 0) + by
  }

  for (const [collection, documents] of Object.entries(remoteByCollection || {})) {
    const byKey = new Map()
    for (const document of documents || []) {
      if (document?.deleted === true) continue
      const source = sourceForDocument(collection, document, { uid, storage })
      if (!source) { skippedCount += 1; continue }
      const group = byKey.get(source.key) || []
      group.push(document)
      byKey.set(source.key, group)
    }

    for (const [key, group] of byKey) {
      const source = LOCAL_SOURCES.find((item) => item.key === key)
      const incoming = valueForSource(source, group)
      if (incoming === undefined) { skippedCount += group.length; continue }
      const existing = readLocal(storage, key)

      if (!has(existing)) {
        writes.push({ key, value: incoming, action: 'created' })
        createdKeys.push(key)
        bump(collection, group.length)
        continue
      }

      if (source.kind === 'day-map') {
        const local = existing && typeof existing === 'object' ? existing : {}
        const added = Object.keys(incoming).filter((day) => !local[day]).length
        if (added) {
          writes.push({ key, value: { ...local, ...incoming }, action: 'merged' })
          mergedKeys.push(key)
          bump(collection, added)
        }
        continue
      }

      if (Array.isArray(incoming) && Array.isArray(existing) && !isSingleValueSource(source)) {
        const seen = new Set(existing.map((entry) => fingerprintFor(collection, entry)))
        // An entry that carries an id this device already has is the same record, edited somewhere
        // else. The local copy wins (rule 3) and the incoming one is dropped: appending it would put
        // two entries with one id in the same list, which no screen expects. A basket row carries no
        // id, it carries a k (the service and its request case), and that is its identity for the
        // same reason: one errand on two phones is one row, not two rows with the same k.
        const localIds = new Set(existing.map((entry) => entry?.id).filter(Boolean).map(String))
        const localKeys = new Set(existing.map((entry) => entry?.k).filter(Boolean).map(String))
        const added = incoming.filter((entry) => !seen.has(fingerprintFor(collection, entry))
          && !(entry?.id && localIds.has(String(entry.id)))
          && !(entry?.k && localKeys.has(String(entry.k))))
        if (added.length) {
          writes.push({ key, value: [...existing, ...added], action: 'merged' })
          mergedKeys.push(key)
          bump(collection, added.length)
        }
        continue
      }

      keptLocalKeys.push(key)
    }
  }

  const restoredCount = Object.values(restoredByCollection).reduce((sum, count) => sum + count, 0)
  // A tombstone is a delete that has to land on every device that still holds the record, not only
  // stop being restored. The device that deleted the entry knows its document id; a device that still
  // has it learns the id from the tombstone and drops its copy. The id is what identity a tombstone
  // can still carry, because it holds no fields to fingerprint; the fingerprint is also checked so a
  // tombstone written before this rule, which still carried its record, is recognised too.
  const removedByCollection = {}
  for (const [collection, documents] of Object.entries(remoteByCollection || {})) {
    const dead = (documents || []).filter((document) => document?.deleted === true)
    if (!dead.length) continue
    const deadIds = new Set(dead.map((document) => String(document?.documentId || document?.id || '')).filter(Boolean))
    const deadPrints = new Set(dead.map((document) => fingerprintFor(collection, document)))
    for (const source of sourcesForCollection(collection)) {
      // A setting is not a record the user counts, and a delete of one is a value change: the device
      // that already holds it keeps it, exactly as rule 3 says.
      if (isSingleValueSource(source)) continue
      const index = writes.findIndex((write) => write.key === source.key)
      const existing = index >= 0 ? writes[index].value : readLocal(storage, source.key)
      if (!has(existing)) continue
      let kept = existing
      let removed = 0
      if (source.kind === 'day-map') {
        const days = { ...(existing && typeof existing === 'object' ? existing : {}) }
        for (const day of Object.keys(days)) {
          if (deadIds.has(documentIdFor(collection, { date: day })) || deadPrints.has(fingerprintFor(collection, { date: day }))) {
            delete days[day]
            removed += 1
          }
        }
        kept = days
      } else if (Array.isArray(existing)) {
        kept = existing.filter((entry) => {
          if (deadIds.has(documentIdFor(collection, { ...entry, sourceKey: source.key }))) return false
          return !deadPrints.has(fingerprintFor(collection, entry))
        })
        removed = existing.length - kept.length
      }
      if (!removed) continue
      removedByCollection[collection] = (removedByCollection[collection] || 0) + removed
      if (index >= 0) writes[index] = { ...writes[index], value: kept, removed }
      else writes.push({ key: source.key, value: kept, action: 'removed', removed })
    }
  }

  return {
    writes, restoredByCollection, restoredCount, createdKeys, mergedKeys, keptLocalKeys, skippedCount,
    removedByCollection, removedCount: Object.values(removedByCollection).reduce((sum, count) => sum + count, 0),
  }
}

// Writing the plan down. A storage that refuses one key (a full quota, a private window) is reported
// per key instead of stopping the rest: half a restore is still better than none, and the caller has
// to know which half.
export function applyRestore(plan, storage) {
  const failedKeys = []
  let applied = 0
  for (const write of plan?.writes || []) {
    if (writeLocal(storage, write.key, write.value)) applied += 1
    else failedKeys.push(write.key)
  }
  return { applied, failedKeys }
}

// The nouns the quiet line uses, in the forms Arabic counts them: 1 and 2 have their own words, 3 to
// 10 take the plural and 11 and up the singular accusative. The tables come from arabicCount.js, so the
// number and the noun cannot drift apart here or on any other screen. The medication forms are the app's
// own words — the family screen says «إضافة دواء أو مكمل», «اسم الدواء كما في الروشتة» and «جرعة دواء»,
// and its export row says «دواء» — so «دوا» would be a second dialect on the same screen.
export const RESTORE_LABELS = Object.freeze({
  meds: MED_COUNT,
  expenses: EXPENSE_COUNT,
  family: FAMILY_RECORD_COUNT,
  khatma: KHATMA_DAY_COUNT,
})

// The same nouns in the English UI, so a notice is not the only Arabic sentence on an English screen.
const RESTORE_LABELS_EN = Object.freeze({
  meds: ['medication', 'medications'],
  expenses: ['expense', 'expenses'],
  family: ['family record', 'family records'],
  khatma: ['khatma day', 'khatma days'],
})

const countLabel = (collection, count, lang) => {
  if (lang === 'en') {
    const [one, many] = RESTORE_LABELS_EN[collection]
    return `${count} ${count === 1 ? one : many}`
  }
  return arabicCount(count, RESTORE_LABELS[collection], { dropDigitForOneTwo: true })
}

const countParts = (byCollection, lang) => Object.keys(RESTORE_LABELS)
  .filter((collection) => Number(byCollection?.[collection] || 0) > 0)
  .map((collection) => countLabel(collection, Number(byCollection[collection]), lang))

const totalOf = (byCollection) => Object.keys(RESTORE_LABELS)
  .reduce((sum, collection) => sum + Number(byCollection?.[collection] || 0), 0)

// What a delete that landed on this device has to say out loud. A record can disappear because
// another phone deleted it, and a screen that stays silent leaves the user thinking the app lost it.
// The reason is in the sentence rather than implied: "فين مصروفي" has one answer and the app gives it.
// Nothing here fires for an account with nothing removed, because a line that says "0" teaches the
// user to ignore the line.
export function removalLine(removedByCollection, lang = 'ar') {
  const parts = countParts(removedByCollection, lang)
  if (!parts.length) return null
  const total = totalOf(removedByCollection)
  if (lang === 'en') {
    return total === 1
      ? `Removed here: ${parts[0]}. It was deleted on another device.`
      : `Removed here: ${parts.join(', ')}. They were deleted on another device.`
  }
  return total === 1
    ? `اتشال من هنا ${parts[0]} لأنه اتحذف من جهاز تاني.`
    : `اتشالوا من هنا ${parts.join(' و')} لأنهم اتحذفوا من جهاز تاني.`
}

// One quiet line, or nothing at all, and it carries both halves of what a restore did: what came back
// and what left. A line that reports only the records it restored leaves the person counting rows and
// guessing, so the deletion rides in the same sentence. Silence is the answer when nothing moved: a
// message that says "restored 0 records" teaches the user to ignore the message.
export function restoreLine(restoredByCollection, removedByCollection, lang = 'ar') {
  if (typeof removedByCollection === 'string') { lang = removedByCollection; removedByCollection = {} }
  const restored = countParts(restoredByCollection, lang)
  const removal = removalLine(removedByCollection, lang)
  if (!restored.length) return removal
  const restoredClause = lang === 'en'
    ? `Restored from your account: ${restored.join(', ')}.`
    : `رجّعنا بياناتك من حسابك: ${restored.join('، ')}.`
  return removal ? `${restoredClause} ${removal}` : restoredClause
}

// The mirror case: a record that never reached the account. A sync that reports only what it uploaded
// teaches people to trust it, so a failed upload says how many records are still only on this phone and
// that it will try again. It lives here because the counted nouns live here: one place owns the forms,
// so "3 مصروفات" reads the same in every sentence the sync can say.
export function syncFailedLine(failedByCollection, lang = 'ar') {
  const parts = countParts(failedByCollection, lang)
  if (!parts.length) return null
  const total = totalOf(failedByCollection)
  if (lang === 'en') {
    return total === 1
      ? `${parts[0]} has not uploaded yet. It is saved on this phone and will be sent when the connection is back.`
      : `${parts.join(', ')} have not uploaded yet. They are saved on this phone and will be sent when the connection is back.`
  }
  return total === 1
    ? `${parts[0]} لسه ما اترفعش. محفوظ على الموبايل وهنحاول تاني.`
    : `${parts.join(' و')} لسه ما اترفعوش. محفوظة على الموبايل وهنحاول تاني.`
}

// The whole pass failed before it could count anything: no network, no permission, a read that threw.
// No number, because a number here would be made up.
// Says what actually happened: the app could not reach the account. It does not say an upload
// failed, because the thing that threw may have been the read, and because on a phone with nothing
// waiting to upload that sentence describes something that never happened.
export function syncUnreachableLine(lang = 'ar') {
  return lang === 'en'
    ? 'Could not reach your account just now. Everything on this phone is unchanged, and the app will try again.'
    : 'مقدرناش نوصل لحسابك دلوقتي. اللي على الموبايل زي ما هو، وهنحاول تاني.'
}

// Plan and apply in one call, shaped for the sync result: what came back, per collection, plus the
// one line a screen may show. The counts are records, not writes, so "12 دوا" means twelve
// medications and not twelve storage keys.
export function restoreLocalFromAccount({ remoteByCollection, storage, uid = null } = {}) {
  const plan = planRestore(remoteByCollection, storage, { uid })
  const applied = applyRestore(plan, storage)
  return {
    writes: plan.writes,
    restoredByCollection: plan.restoredByCollection,
    restoredCount: plan.restoredCount,
    removedByCollection: plan.removedByCollection,
    removedCount: plan.removedCount,
    removedKeys: plan.writes.filter((write) => write.removed > 0).map((write) => write.key),
    restoredKeys: [...plan.createdKeys, ...plan.mergedKeys],
    keptLocalKeys: plan.keptLocalKeys,
    restoreSkippedCount: plan.skippedCount,
    applied: applied.applied,
    failedKeys: applied.failedKeys,
    line: restoreLine(plan.restoredByCollection, plan.removedByCollection),
    removedLine: removalLine(plan.removedByCollection),
  }
}
