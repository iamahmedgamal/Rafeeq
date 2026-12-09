import { getVaultScope, vaultDbName } from './vaultScope.js'

export const VAULT_DOCUMENTS = 'docs'
export const VAULT_KEYS = 'keys'
export const VAULT_DB_VERSION = 3

// Opens a vault database by name. The migration needs to open the older, device-wide database, so the
// name is a parameter here and the scope is only decided in openVaultDatabase below.
export function openDatabaseNamed(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, VAULT_DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(VAULT_DOCUMENTS)) db.createObjectStore(VAULT_DOCUMENTS, { keyPath:'id' })
      if (!db.objectStoreNames.contains(VAULT_KEYS)) db.createObjectStore(VAULT_KEYS, { keyPath:'id' })
    }
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  })
}

// The vault of one account: `rafeeq_vault_db__<scope>`. Two accounts on the same device never share it.
export function openVaultDatabase(scope = getVaultScope()) {
  return openDatabaseNamed(vaultDbName(scope))
}

export async function vaultTransaction(store, mode, operation, scope = getVaultScope()) {
  const db=await openVaultDatabase(scope)
  try {
    return await new Promise((resolve, reject) => {
      const transaction=db.transaction(store,mode)
      const request=operation(transaction.objectStore(store))
      transaction.oncomplete=()=>resolve(request?.result)
      transaction.onabort=()=>reject(transaction.error||new Error('Vault operation canceled'))
      transaction.onerror=()=>reject(transaction.error)
    })
  } finally { db.close() }
}

