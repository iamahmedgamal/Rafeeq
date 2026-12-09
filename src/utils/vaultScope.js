// Which vault belongs to which account.
//
// The vault used to be one store for the whole device: one IndexedDB database and one set of
// localStorage keys, so a second account signing in on the same browser saw the first account's
// documents, could delete them without the PIN, and could replace the lock and strand them. The vault
// is now named after the account that is signed in, and the scope is the only thing that decides
// which store the vault screen opens.
//
// The scope is set once by App.jsx from the signed-in user, before the vault renders, and read back
// by every vault module at call time. An empty uid means a guest: the guest gets the 'local' scope,
// and its vault moves to the account the first time that person signs in (see vaultMigrate.js).

export const GUEST_SCOPE = 'local'
export const LEGACY_DB_NAME = 'rafeeq_vault_db'
export const MIGRATE_MARKER = 'rfq_vault_migrated_to'
export const MIGRATE_JOURNAL = 'rfq_vault_migrate_v1'
export const GUEST_MIGRATE_JOURNAL = 'rfq_vault_migrate_guest_v1'

// The base name of every vault key. A stored key is `${base}::${scope}`; the bare base name is the
// pre-scope layout and is only ever read by the migration.
export const VAULT_KEY_NAMES = Object.freeze({
  meta: 'rfq_vault_v2',
  legacyPin: 'rfq_vault_pin',
  attempts: 'rfq_vault_attempts',
  bio: 'rfq_vault_bio',
  intro: 'rfq_vault_intro',
  active: 'rfq_vault_active',
  backupAt: 'rfq_vault_backup_at',
  restoreJournal: 'rfq_vault_restore_v1',
})

const SAFE = /^[A-Za-z0-9_-]{1,128}$/

export function vaultScopeFor(uid) {
  const value = String(uid || '').trim()
  return SAFE.test(value) ? value : GUEST_SCOPE
}

let current = GUEST_SCOPE

// Called by App.jsx on every render with the signed-in uid ('' when signed out).
export function setVaultScope(uid) {
  current = vaultScopeFor(uid)
  return current
}

export function getVaultScope() {
  return current
}

export function vaultDbName(scope = current) {
  return `${LEGACY_DB_NAME}__${scope}`
}

export function vaultKey(base, scope = current) {
  return `${base}::${scope}`
}

export function isVaultKey(key) {
  return typeof key === 'string' && Object.values(VAULT_KEY_NAMES).some(base => key.startsWith(`${base}::`))
}

export function vaultKeyScope(key) {
  if (!isVaultKey(key)) return null
  return key.slice(key.lastIndexOf('::') + 2)
}

// Deleting one account must not take another account's vault lock with it. Everything else on the
// device is cleared, as it was before; only the vault keys of the other accounts survive.
export function clearDeviceStorageKeepingOtherVaults(storage = globalThis.localStorage, scope = current) {
  try {
    const keep = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (!key) continue
      const owner = vaultKeyScope(key)
      if (owner && owner !== scope) keep.push([key, storage.getItem(key)])
    }
    storage.clear()
    for (const [key, value] of keep) if (value !== null) storage.setItem(key, value)
    return keep.length
  } catch { return 0 }
}
