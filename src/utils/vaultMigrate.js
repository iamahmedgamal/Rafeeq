// Moving an older vault onto an account, once, without ever losing a document.
//
// Two older layouts exist and both are handled here:
//   1. the device-wide vault (`rafeeq_vault_db` plus bare localStorage keys) that every build before
//      per-account scoping wrote to;
//   2. a guest vault (`…__local`) written after scoping by someone who had not signed in yet.
//
// Both move to the account that is signed in, only while that account has no vault of its own, and
// only with a journal: a crash halfway leaves the copy resumable, and the older vault is deleted last,
// after the new one has been counted. Nothing here ever deletes a vault belonging to another account.
import { openDatabaseNamed, VAULT_DOCUMENTS, VAULT_KEYS } from './vaultStorage.js'
import {
  GUEST_MIGRATE_JOURNAL, GUEST_SCOPE, LEGACY_DB_NAME, MIGRATE_JOURNAL, MIGRATE_MARKER,
  VAULT_KEY_NAMES, getVaultScope, vaultDbName, vaultKey,
} from './vaultScope.js'
import { vt } from './vaultI18n.js'

// The older vault is never deleted on the first open. It is kept, under the account's own name, until
// the copy has proven itself: seven days have passed AND the user has opened three documents from the
// new vault, whichever of those is later. An extra copy on the phone costs nothing and can save someone
// whose migration went wrong in a way the tests did not imagine.
export const LEGACY_COPY_PREFIX = 'rafeeq_vault_db__legacy_'
export const LEGACY_KEEP_DAYS = 7
export const LEGACY_KEEP_OPENS = 3
const DAY_MS = 24 * 60 * 60 * 1000

export const legacyCopyName = scope => `${LEGACY_COPY_PREFIX}${scope}`
const keepKey = scope => `rfq_vault_legacy_keep::${scope}`

function readKeep(storage, scope) {
  try {
    const raw = storage.getItem(keepKey(scope))
    if (!raw) return null
    const state = JSON.parse(raw)
    return state && typeof state === 'object' ? state : null
  } catch { return null }
}

const KEY_NAMES = Object.values(VAULT_KEY_NAMES)

function databaseState(name) {
  return new Promise(resolve => {
    let created = false
    let request
    try { request = indexedDB.open(name) } catch { resolve({ exists: false, stores: [] }); return }
    request.onupgradeneeded = () => { created = true }
    request.onsuccess = () => {
      const db = request.result
      const stores = Array.from(db.objectStoreNames)
      db.close()
      if (created) { try { indexedDB.deleteDatabase(name) } catch {} resolve({ exists: false, stores: [] }); return }
      resolve({ exists: true, stores })
    }
    request.onerror = () => resolve({ exists: false, stores: [] })
  })
}

function readAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).getAll()
    transaction.oncomplete = () => resolve(request.result || [])
    transaction.onabort = () => reject(transaction.error || new Error(vt('تعذر قراءة الخزنة القديمة.')))
    transaction.onerror = () => reject(transaction.error)
  })
}

function countOf(db, storeName) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).count()
    transaction.oncomplete = () => resolve(Number(request.result) || 0)
    transaction.onabort = () => reject(transaction.error)
    transaction.onerror = () => reject(transaction.error)
  })
}

function writeAll(db, docs, keys) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([VAULT_DOCUMENTS, VAULT_KEYS], 'readwrite')
    const docStore = transaction.objectStore(VAULT_DOCUMENTS)
    const keyStore = transaction.objectStore(VAULT_KEYS)
    for (const row of docs) docStore.put(row)
    for (const row of keys) keyStore.put(row)
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error || new Error(vt('تعذر ترحيل الخزنة.')))
    transaction.onerror = () => reject(transaction.error)
  })
}

function deleteDatabase(name) {
  return new Promise(resolve => {
    try {
      const request = indexedDB.deleteDatabase(name)
      request.onsuccess = request.onerror = request.onblocked = () => resolve()
    } catch { resolve() }
  })
}

function copyMetadata(storage, fromPrefix, toPrefix) {
  for (const name of KEY_NAMES) {
    const value = storage.getItem(fromPrefix(name))
    if (value === null) continue
    const target = toPrefix(name)
    if (storage.getItem(target) === null) storage.setItem(target, value)
  }
}

// Copies one store's rows and keys into the scope's own database. Idempotent: put() by id.
async function copyDatabase(fromName, scope) {
  const source = await openDatabaseNamed(fromName)
  let docs = [], keys = []
  try {
    docs = await readAll(source, VAULT_DOCUMENTS)
    keys = await readAll(source, VAULT_KEYS)
  } finally { source.close() }
  const target = await openDatabaseNamed(vaultDbName(scope))
  try {
    await writeAll(target, docs, keys)
    const written = await countOf(target, VAULT_DOCUMENTS)
    if (written < docs.length) throw new Error(vt('تعذر ترحيل الخزنة كاملة. لم يتم حذف أي مستند.'))
  } finally { target.close() }
  return { docs: docs.length, keys: keys.length }
}

// Copies an older database to the account's legacy copy, once. The copy is what the retention rule
// below eventually deletes; the older database itself is only removed after this copy is counted.
async function retainCopy(fromName, storage, scope) {
  if (readKeep(storage, scope)) return false
  const state = await databaseState(fromName)
  if (!state.exists || !state.stores.includes(VAULT_DOCUMENTS)) return false
  const source = await openDatabaseNamed(fromName)
  let docs = [], keys = []
  try {
    docs = await readAll(source, VAULT_DOCUMENTS)
    keys = await readAll(source, VAULT_KEYS)
  } finally { source.close() }
  const target = await openDatabaseNamed(legacyCopyName(scope))
  try {
    await writeAll(target, docs, keys)
    const written = await countOf(target, VAULT_DOCUMENTS)
    if (written < docs.length) throw new Error(vt('تعذر الاحتفاظ بنسخة من الخزنة القديمة. لم يتم حذف أي مستند.'))
  } finally { target.close() }
  storage.setItem(keepKey(scope), JSON.stringify({ v: 1, db: legacyCopyName(scope), at: Date.now(), opened: [] }))
  return true
}

async function claimLegacyVault(storage, scope) {
  const marker = storage.getItem(MIGRATE_MARKER)
  if (marker && marker !== scope) return { migrated: false, claimedBy: marker }
  if (marker === scope) {
    // A previous run got as far as the marker: finish the cleanup it may not have reached, keeping the
    // account's copy of the older vault if it was never taken.
    await retainCopy(LEGACY_DB_NAME, storage, scope)
    for (const name of KEY_NAMES) storage.removeItem(name)
    await deleteDatabase(LEGACY_DB_NAME)
    return { migrated: false }
  }
  const journal = storage.getItem(MIGRATE_JOURNAL)
  if (journal) {
    try { if (JSON.parse(journal)?.to !== scope) return { migrated: false } } catch {}
  }
  const state = await databaseState(LEGACY_DB_NAME)
  const hasKeys = KEY_NAMES.some(name => storage.getItem(name) !== null)
  if (!state.exists && !hasKeys) return { migrated: false }

  storage.setItem(MIGRATE_JOURNAL, JSON.stringify({ v: 1, to: scope, at: Date.now() }))
  let copied = { docs: 0, keys: 0 }
  if (state.exists && state.stores.includes(VAULT_DOCUMENTS)) copied = await copyDatabase(LEGACY_DB_NAME, scope)
  copyMetadata(storage, name => name, name => vaultKey(name, scope))
  // The marker is written before anything is deleted: from here on the older vault can never be
  // claimed by a second account, even if the delete below never runs.
  storage.setItem(MIGRATE_MARKER, scope)
  storage.removeItem(MIGRATE_JOURNAL)
  await retainCopy(LEGACY_DB_NAME, storage, scope)
  for (const name of KEY_NAMES) storage.removeItem(name)
  await deleteDatabase(LEGACY_DB_NAME)
  return { migrated: true, ...copied }
}

async function moveGuestVault(storage, scope) {
  const journal = storage.getItem(GUEST_MIGRATE_JOURNAL)
  if (journal) {
    try { if (JSON.parse(journal)?.to !== scope) return { migrated: false } } catch {}
  }
  const guestDb = vaultDbName(GUEST_SCOPE)
  const state = await databaseState(guestDb)
  const hasGuestKeys = KEY_NAMES.some(name => storage.getItem(vaultKey(name, GUEST_SCOPE)) !== null)
  if (!state.exists && !hasGuestKeys) return { migrated: false }

  // Adopt the guest vault only into an empty account vault. A guest document is sealed with the
  // guest's PIN, so folding it into an account that already has a lock would leave it unreadable.
  const targetState = await databaseState(vaultDbName(scope))
  const targetHasLock = storage.getItem(vaultKey(VAULT_KEY_NAMES.meta, scope)) !== null
  let targetRows = 0
  if (targetState.exists && targetState.stores.includes(VAULT_DOCUMENTS)) {
    const target = await openDatabaseNamed(vaultDbName(scope))
    try { targetRows = await countOf(target, VAULT_DOCUMENTS) } finally { target.close() }
  }
  if (targetHasLock || targetRows > 0) return { migrated: false, keptGuest: true }

  storage.setItem(GUEST_MIGRATE_JOURNAL, JSON.stringify({ v: 1, to: scope, at: Date.now() }))
  let copied = { docs: 0, keys: 0 }
  if (state.exists && state.stores.includes(VAULT_DOCUMENTS)) copied = await copyDatabase(guestDb, scope)
  copyMetadata(storage, name => vaultKey(name, GUEST_SCOPE), name => vaultKey(name, scope))
  await retainCopy(guestDb, storage, scope)
  for (const name of KEY_NAMES) storage.removeItem(vaultKey(name, GUEST_SCOPE))
  storage.removeItem(GUEST_MIGRATE_JOURNAL)
  await deleteDatabase(guestDb)
  return { migrated: true, ...copied }
}

// Runs before the vault reads anything. Safe to call on every open: with nothing to move it returns
// immediately, and the marker keeps it from ever running twice.
const inFlight = new Map()

export async function ensureVaultScope(scope = getVaultScope(), { storage = globalThis.localStorage } = {}) {
  if (!storage || typeof indexedDB === 'undefined') return { migrated: false }
  const run = async () => {
    const moved = scope === GUEST_SCOPE ? { migrated: false } : await moveGuestVault(storage, scope)
    const legacy = await claimLegacyVault(storage, scope)
    return { migrated: !!(moved.migrated || legacy.migrated), guest: !!moved.migrated, legacy: !!legacy.migrated }
  }
  const locks = globalThis.navigator?.locks
  if (locks?.request) return locks.request('rafeeq-vault-migrate', run)
  // One migration per page even without Web Locks: two screens opening the vault at the same moment
  // must not both move the same documents and delete the older copy under each other.
  if (!inFlight.has(scope)) inFlight.set(scope, run().finally(() => inFlight.delete(scope)))
  return inFlight.get(scope)
}

// A document the user opened from the new vault. Three of them, plus a week, is what retires the copy.
export function markLegacyCopyDocumentOpened(scope = getVaultScope(), id, { storage = globalThis.localStorage } = {}) {
  const state = readKeep(storage, scope)
  if (!state || !id) return false
  const opened = Array.isArray(state.opened) ? state.opened : []
  if (opened.includes(id)) return false
  opened.push(id)
  storage.setItem(keepKey(scope), JSON.stringify({ ...state, opened }))
  return true
}

// What the vault screen needs to say: whether an older copy is still on the device, when it was taken
// and how many documents have been opened since. Null when there is nothing kept.
export function legacyCopyState(scope = getVaultScope(), { storage = globalThis.localStorage } = {}) {
  const state = readKeep(storage, scope)
  if (!state) return null
  return { db: state.db || legacyCopyName(scope), at: Number(state.at) || 0, opened: Array.isArray(state.opened) ? state.opened.length : 0, needsDays: LEGACY_KEEP_DAYS, needsOpens: LEGACY_KEEP_OPENS }
}

// Deletes the kept copy once the later of the two conditions is met. Safe to call on every vault open.
export async function sweepLegacyCopy(scope = getVaultScope(), { storage = globalThis.localStorage, now = Date.now() } = {}) {
  const state = readKeep(storage, scope)
  if (!state) return { removed: false }
  const oldEnough = now - Number(state.at || 0) >= LEGACY_KEEP_DAYS * DAY_MS
  const usedEnough = Array.isArray(state.opened) && state.opened.length >= LEGACY_KEEP_OPENS
  if (!oldEnough || !usedEnough) return { removed: false, oldEnough, usedEnough }
  await deleteDatabase(state.db || legacyCopyName(scope))
  storage.removeItem(keepKey(scope))
  return { removed: true }
}

// The kept copy belongs to the account and goes with it when the account is deleted.
export async function dropLegacyCopy(scope = getVaultScope(), { storage = globalThis.localStorage } = {}) {
  const state = readKeep(storage, scope)
  await deleteDatabase(state?.db || legacyCopyName(scope))
  storage.removeItem(keepKey(scope))
}
