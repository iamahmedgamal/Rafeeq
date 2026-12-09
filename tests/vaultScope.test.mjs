// The vault belongs to an account, not to the device. These tests are the ones that would have caught
// the hole: a second account on the same browser could see the first account's documents, delete them
// without the PIN, and replace the lock. They run on a real IndexedDB (fake-indexeddb) and the real
// modules, and every assertion is about what is in the store afterwards, not about which function ran.
import 'fake-indexeddb/auto'
import { webcrypto } from 'node:crypto'
if (!globalThis.crypto) globalThis.crypto = webcrypto
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openDatabaseNamed, vaultTransaction, VAULT_DOCUMENTS as DOCS } from '../src/utils/vaultStorage.js'
import { createVaultMeta, sealDoc, unsealDoc, wipeVault } from '../src/utils/vaultCrypto.js'
import {
  GUEST_SCOPE, LEGACY_DB_NAME, MIGRATE_JOURNAL, MIGRATE_MARKER, VAULT_KEY_NAMES,
  clearDeviceStorageKeepingOtherVaults, vaultDbName, vaultKey,
} from '../src/utils/vaultScope.js'
import {
  LEGACY_COPY_PREFIX, dropLegacyCopy, ensureVaultScope, legacyCopyName, markLegacyCopyDocumentOpened, sweepLegacyCopy,
} from '../src/utils/vaultMigrate.js'

const ITER = 1000
const A = 'uid-a', B = 'uid-b'
const DOC = { id: 'v_1', createdAt: 1_700_000_000_000, cat: 'جواز سفر', title: 'جوازي', expiry: '2031-05-01', images: ['data:image/jpeg;base64,AAAA'] }

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    clear: () => map.clear(),
    key: i => [...map.keys()][i] ?? null,
    get length() { return map.size },
  }
}

const allIn = scope => vaultTransaction(DOCS, 'readonly', s => s.getAll(), scope)
const countIn = scope => vaultTransaction(DOCS, 'readonly', s => s.count(), scope)
const putIn = (scope, row) => vaultTransaction(DOCS, 'readwrite', s => s.put(row), scope)
const lockOf = (storage, scope) => storage.getItem(vaultKey(VAULT_KEY_NAMES.meta, scope))
const ids = async scope => (await allIn(scope)).map(row => row.id).sort()

const deleteDb = name => new Promise(res => {
  const request = indexedDB.deleteDatabase(name)
  request.onsuccess = request.onerror = request.onblocked = () => res()
})

function dbExists(name) {
  return new Promise(res => {
    let created = false
    const request = indexedDB.open(name)
    request.onupgradeneeded = () => { created = true }
    request.onsuccess = () => { request.result.close(); if (created) { indexedDB.deleteDatabase(name); res(false); return } res(true) }
    request.onerror = () => res(false)
  })
}

async function seedLegacy(rows, meta) {
  const db = await openDatabaseNamed(LEGACY_DB_NAME)
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction([DOCS, 'keys'], 'readwrite')
      for (const row of rows) transaction.objectStore(DOCS).put(row)
      transaction.objectStore('keys').put({ id: 'bio', key: 'legacy-bio' })
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
    })
  } finally { db.close() }
  if (meta) globalThis.localStorage.setItem(VAULT_KEY_NAMES.meta, JSON.stringify(meta))
}

async function rowsInNamedDb(name) {
  const db = await openDatabaseNamed(name)
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction([DOCS], 'readonly')
      const request = transaction.objectStore(DOCS).getAll()
      transaction.oncomplete = () => resolve(request.result || [])
      transaction.onabort = () => reject(transaction.error)
    })
  } finally { db.close() }
}

async function resetDevice(storage = memoryStorage()) {
  for (const name of [LEGACY_DB_NAME, vaultDbName(GUEST_SCOPE), vaultDbName(A), vaultDbName(B), legacyCopyName(A), legacyCopyName(B)]) await deleteDb(name)
  globalThis.localStorage = storage
  return storage
}

test('two accounts on one device never see, delete or relock each other', async () => {
  const storage = await resetDevice()
  const { key, meta } = await createVaultMeta('111111', ITER)
  await putIn(A, await sealDoc(key, DOC))
  storage.setItem(vaultKey(VAULT_KEY_NAMES.meta, A), JSON.stringify(meta))

  assert.notEqual(vaultDbName(A), vaultDbName(B), 'each account gets its own database')
  assert.deepEqual(await allIn(B), [], 'the second account sees nothing')
  assert.equal(lockOf(storage, B), null, 'and has no lock to inherit')

  await vaultTransaction(DOCS, 'readwrite', s => s.delete(DOC.id), B)
  assert.deepEqual(await ids(A), [DOC.id], "the second account's delete does not touch the first account's document")

  const second = await createVaultMeta('222222', ITER)
  storage.setItem(vaultKey(VAULT_KEY_NAMES.meta, B), JSON.stringify(second.meta))
  await wipeVault(B)
  assert.equal(await countIn(A), 1, "the second account's wipe leaves the first account's document")
  assert.ok(lockOf(storage, A), "and its lock")

  assert.deepEqual(await unsealDoc(key, (await allIn(A))[0]), DOC, 'the first account still opens its own document')
})

test('the old device-wide vault moves to the signed-in account once, and never to a second one', async () => {
  const storage = await resetDevice()
  const { key, meta } = await createVaultMeta('111111', ITER)
  await seedLegacy([await sealDoc(key, DOC), await sealDoc(key, { ...DOC, id: 'v_2', title: 'عقد' })], meta)

  const moved = await ensureVaultScope(A, { storage })
  assert.ok(moved.migrated, 'the migration reports that it moved something')
  assert.deepEqual(await ids(A), ['v_1', 'v_2'], 'both documents are on the account')
  assert.equal(lockOf(storage, A), JSON.stringify(meta), 'the PIN lock moved with them')
  assert.equal(storage.getItem(VAULT_KEY_NAMES.meta), null, 'the bare device-wide key is gone')
  assert.equal(storage.getItem(MIGRATE_MARKER), A, 'the device records which account claimed it')
  assert.equal(await dbExists(LEGACY_DB_NAME), false, 'the device-wide database is deleted, not left behind')

  const later = await ensureVaultScope(B, { storage })
  assert.ok(!later.migrated, 'a second account cannot claim the same vault')
  assert.deepEqual(await allIn(B), [])
  assert.equal(lockOf(storage, B), null)
  assert.equal(storage.getItem(MIGRATE_MARKER), A, 'the claim still belongs to the first account')
})

test('a migration interrupted halfway finishes on the next open and never duplicates a document', async () => {
  const storage = await resetDevice()
  const { key, meta } = await createVaultMeta('111111', ITER)
  await seedLegacy([await sealDoc(key, DOC), await sealDoc(key, { ...DOC, id: 'v_2', title: 'عقد' })], meta)
  // The crash: one row already copied, the journal still says the move is in progress.
  await putIn(A, await sealDoc(key, DOC))
  storage.setItem(MIGRATE_JOURNAL, JSON.stringify({ v: 1, to: A, at: Date.now() }))

  const moved = await ensureVaultScope(A, { storage })
  assert.ok(moved.migrated)
  assert.deepEqual(await ids(A), ['v_1', 'v_2'], 'the second row is copied and the first is not duplicated')
  assert.equal(await countIn(A), 2)
  assert.equal(await dbExists(LEGACY_DB_NAME), false, 'and the older database is only deleted after the copy is complete')
  assert.equal(storage.getItem(MIGRATE_JOURNAL), null)
})

test('a guest vault moves to the account on first sign-in, unless that account already has a lock', async () => {
  const storage = await resetDevice()
  const guest = await createVaultMeta('222222', ITER)
  await putIn(GUEST_SCOPE, await sealDoc(guest.key, DOC))
  storage.setItem(vaultKey(VAULT_KEY_NAMES.meta, GUEST_SCOPE), JSON.stringify(guest.meta))

  const moved = await ensureVaultScope(A, { storage })
  assert.ok(moved.guest, 'the guest vault is adopted')
  assert.deepEqual(await ids(A), [DOC.id])
  assert.equal(lockOf(storage, A), JSON.stringify(guest.meta), 'the guest PIN becomes the account lock')
  assert.equal(lockOf(storage, GUEST_SCOPE), null, 'and the guest copy is removed')

  // An account that already has a lock keeps its own vault: a guest document is sealed with the guest
  // PIN, so folding it in would leave it unreadable.
  const second = await resetDevice()
  const guest2 = await createVaultMeta('333333', ITER)
  await putIn(GUEST_SCOPE, await sealDoc(guest2.key, DOC))
  second.setItem(vaultKey(VAULT_KEY_NAMES.meta, GUEST_SCOPE), JSON.stringify(guest2.meta))
  const own = await createVaultMeta('444444', ITER)
  await putIn(A, await sealDoc(own.key, { ...DOC, id: 'v_own' }))
  second.setItem(vaultKey(VAULT_KEY_NAMES.meta, A), JSON.stringify(own.meta))

  const kept = await ensureVaultScope(A, { storage: second })
  assert.ok(!kept.migrated)
  assert.deepEqual(await ids(A), ['v_own'], 'the account keeps its own vault')
  assert.ok(lockOf(second, GUEST_SCOPE), 'and the guest vault is left where it is, not deleted')
})

test('deleting an account clears the device but keeps the other account vault keys', async () => {
  const storage = await resetDevice()
  storage.setItem('rfq_lang', 'ar')
  storage.setItem(vaultKey(VAULT_KEY_NAMES.meta, A), '{"v":2}')
  storage.setItem(vaultKey(VAULT_KEY_NAMES.meta, B), '{"v":2}')

  const kept = clearDeviceStorageKeepingOtherVaults(storage, A)
  assert.equal(kept, 1)
  assert.equal(storage.getItem('rfq_lang'), null, 'the rest of the device state is cleared')
  assert.equal(storage.getItem(vaultKey(VAULT_KEY_NAMES.meta, A)), null, "the deleted account's lock is gone")
  assert.equal(storage.getItem(vaultKey(VAULT_KEY_NAMES.meta, B)), '{"v":2}', "the other account's lock survives")
})

test('the vault screen says what actually happens to the files, with a backup button next to it', () => {
  const source = readFileSync(new URL('../src/components/Vault.jsx', import.meta.url), 'utf8')
  assert.match(source, /الخزنة على التليفون ده/)
  assert.match(source, /لو مسحت التطبيق/)
  assert.match(source, /نزّل نسخة احتياطية الآن/)
  // It used to say the files were unrecoverable, which stopped being true when the cloud copy and its
  // restore button arrived on the same screen: the two lines contradicted each other.
  assert.doesNotMatch(source, /ومحدش يقدر يسترجعها/)
  assert.match(source, /لو فعّلت النسخة السحابية/)
  // The line appears on the locked screen too: a locked user is the one most likely to lose the files.
  const locked = source.slice(source.indexOf("if(!unlocked)return"), source.indexOf('const exportBackup'))
  assert.match(locked, /الخزنة على التليفون ده/)
  assert.match(locked, /النسخة السحابية/)
})

test('the older vault is kept as a per-account copy instead of being deleted', async () => {
  const storage = await resetDevice()
  const { key, meta } = await createVaultMeta('111111', ITER)
  await seedLegacy([await sealDoc(key, DOC), await sealDoc(key, { ...DOC, id: 'v_2', title: 'عقد' })], meta)

  await ensureVaultScope(A, { storage })

  assert.ok(legacyCopyName(A).startsWith(LEGACY_COPY_PREFIX), 'the copy is named after the account')
  assert.deepEqual((await rowsInNamedDb(legacyCopyName(A))).map(row => row.id).sort(), ['v_1', 'v_2'], 'the copy holds the same documents')
  assert.equal(await dbExists(LEGACY_DB_NAME), false, 'the shared device-wide name is gone, so no second account can claim it')
  assert.equal(await countIn(A), 2)
})

test('the kept copy is retired only after a week and three opened documents, whichever is later', async () => {
  const storage = await resetDevice()
  const { key, meta } = await createVaultMeta('111111', ITER)
  await seedLegacy([await sealDoc(key, DOC)], meta)
  await ensureVaultScope(A, { storage })
  const week = 7 * 24 * 60 * 60 * 1000

  // A week has passed, but the user has opened nothing: the copy stays.
  assert.equal((await sweepLegacyCopy(A, { storage, now: Date.now() + week + 1000 })).removed, false)
  assert.equal(await dbExists(legacyCopyName(A)), true)

  // Three documents opened, but only a day has passed: the copy stays.
  const fresh = await resetDevice()
  await seedLegacy([await sealDoc(key, DOC)], meta)
  await ensureVaultScope(A, { storage: fresh })
  markLegacyCopyDocumentOpened(A, 'v_1', { storage: fresh })
  markLegacyCopyDocumentOpened(A, 'v_2', { storage: fresh })
  assert.equal((await sweepLegacyCopy(A, { storage: fresh, now: Date.now() + 24 * 60 * 60 * 1000 })).removed, false)
  assert.equal(await dbExists(legacyCopyName(A)), true)

  // Both: the copy is deleted, and only then.
  markLegacyCopyDocumentOpened(A, 'v_3', { storage: fresh })
  const swept = await sweepLegacyCopy(A, { storage: fresh, now: Date.now() + week + 1000 })
  assert.equal(swept.removed, true)
  assert.equal(await dbExists(legacyCopyName(A)), false)
})

test('opening the same document twice counts once, and deleting the account drops the copy', async () => {
  const storage = await resetDevice()
  const { key, meta } = await createVaultMeta('111111', ITER)
  await seedLegacy([await sealDoc(key, DOC)], meta)
  await ensureVaultScope(A, { storage })

  assert.equal(markLegacyCopyDocumentOpened(A, 'v_1', { storage }), true)
  assert.equal(markLegacyCopyDocumentOpened(A, 'v_1', { storage }), false, 'the same document does not count twice')
  assert.equal(markLegacyCopyDocumentOpened(A, 'v_2', { storage }), true)
  const week = 7 * 24 * 60 * 60 * 1000
  assert.equal((await sweepLegacyCopy(A, { storage, now: Date.now() + week + 1000 })).removed, false, 'two documents is not three')

  await dropLegacyCopy(A, { storage })
  assert.equal(await dbExists(legacyCopyName(A)), false, 'deleting the account takes the kept copy with it')
  assert.equal(storage.getItem('rfq_vault_legacy_keep::' + A), null)
})

test('a guest vault is kept as a copy too, not deleted on adoption', async () => {
  const storage = await resetDevice()
  const guest = await createVaultMeta('222222', ITER)
  await putIn(GUEST_SCOPE, await sealDoc(guest.key, DOC))
  storage.setItem(vaultKey(VAULT_KEY_NAMES.meta, GUEST_SCOPE), JSON.stringify(guest.meta))

  await ensureVaultScope(A, { storage })

  assert.deepEqual((await rowsInNamedDb(legacyCopyName(A))).map(row => row.id), [DOC.id], 'the guest vault survives as the account copy')
  assert.equal(await dbExists(vaultDbName(GUEST_SCOPE)), false)
})
