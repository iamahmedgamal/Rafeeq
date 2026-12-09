// The vault is the one part of the app whose only copy is on the device, so the storage layer gets the
// same treatment the rules get: a real IndexedDB (fake-indexeddb), the real modules, and assertions on
// what is actually in the store afterwards. The crypto layer has its own tests in
// tests/v1_2_0_vault.test.mjs; nothing there touches the store, the delete, the wipe or a reinstall.
import 'fake-indexeddb/auto'
import { webcrypto } from 'node:crypto'
if (!globalThis.crypto) globalThis.crypto = webcrypto
import test from 'node:test'
import assert from 'node:assert/strict'
import { openVaultDatabase, vaultTransaction, VAULT_DOCUMENTS as DOCS } from '../src/utils/vaultStorage.js'
import { createVaultMeta, openVault, sealDoc, unsealDoc, wipeVault } from '../src/utils/vaultCrypto.js'
import { VAULT_KEY_NAMES, getVaultScope, setVaultScope, vaultDbName, vaultKey } from '../src/utils/vaultScope.js'
import { validateVaultBackup, restoreVaultBackup } from '../src/utils/vaultRestore.js'

const ITER = 1000 // fast for tests; the app uses PBKDF2_ITERATIONS
const POLICY = { freeDocuments: 2, proDocuments: 20, documentMiB: 1, vaultMiB: 2 }
const DOC = { id: 'v_1', createdAt: 1_700_000_000_000, cat: 'جواز سفر', title: 'جوازي', expiry: '2031-05-01', images: ['data:image/jpeg;base64,AAAA'] }
const SECRETS = ['جواز سفر', 'جوازي', '2031-05-01', 'data:image']
const SCOPE = 'test-account'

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

globalThis.localStorage = memoryStorage()
setVaultScope(SCOPE)
const metaKey = () => vaultKey(VAULT_KEY_NAMES.meta, SCOPE)

const rows = () => vaultTransaction(DOCS, 'readonly', s => s.getAll())
const count = () => vaultTransaction(DOCS, 'readonly', s => s.count())
const put = row => vaultTransaction(DOCS, 'readwrite', s => s.put(row))
const dbDel = id => vaultTransaction(DOCS, 'readwrite', s => s.delete(id))
const dropDatabase = () => new Promise(res => {
  const request = indexedDB.deleteDatabase(vaultDbName(getVaultScope()))
  request.onsuccess = request.onerror = request.onblocked = () => res()
})

// What a reinstall leaves behind: no database, no localStorage. Nothing else on the device is touched.
async function reinstall() {
  await dropDatabase()
  globalThis.localStorage = memoryStorage()
}

test('a saved document leaves nothing readable in the store, and only its own PIN opens it', async () => {
  await reinstall()
  const { key, meta } = await createVaultMeta('482913', ITER)
  await put(await sealDoc(key, DOC))

  const [row] = await rows()
  assert.deepEqual(Object.keys(row).sort(), ['createdAt', 'enc', 'id'], 'the store keeps the identity and one ciphertext box')
  const raw = JSON.stringify(row)
  for (const secret of SECRETS) assert.ok(!raw.includes(secret), `${secret} must not appear in the stored row`)

  assert.equal(await openVault('000000', meta), null, 'a wrong PIN does not open the vault')
  const stranger = await createVaultMeta('999999', ITER)
  await assert.rejects(unsealDoc(stranger.key, row), 'a key from another PIN cannot read the document')
  assert.deepEqual(await unsealDoc(key, row), DOC, 'the right PIN gets the document back unchanged')
})

test('deleting a document removes the row, and reopening the database does not bring it back', async () => {
  await reinstall()
  const { key } = await createVaultMeta('482913', ITER)
  await put(await sealDoc(key, DOC))
  await put(await sealDoc(key, { ...DOC, id: 'v_2', title: 'عقد' }))
  assert.equal(await count(), 2)

  await dbDel('v_1')
  assert.deepEqual((await rows()).map(row => row.id), ['v_2'], 'the row is gone from the store')

  // Every read opens the database again, so this is what the app sees after a restart: nothing re-adds it.
  assert.deepEqual((await rows()).map(row => row.id), ['v_2'])
  assert.equal(await count(), 1)
  const db = await openVaultDatabase()
  try {
    assert.deepEqual(Array.from(db.objectStoreNames).sort(), ['docs', 'keys'])
  } finally { db.close() }
})

test('a reinstall starts empty, and only an exported backup brings documents back', async () => {
  await reinstall()
  const { key, meta } = await createVaultMeta('482913', ITER)
  await put(await sealDoc(key, DOC))
  const exported = { v: 2, scope: SCOPE, exportedAt: new Date().toISOString(), meta, docs: await rows() }
  assert.equal(await count(), 1)

  await reinstall()

  assert.equal(await count(), 0, 'a fresh install has no documents')
  assert.equal(globalThis.localStorage.getItem(metaKey()), null, 'and no lock either')
  assert.ok(await openVault('482913', meta), 'the backup still carries a working lock, the device just no longer holds it')

  const restored = await validateVaultBackup(exported, { policy: POLICY, isPro: false, fileBytes: JSON.stringify(exported).length, pin: '482913' })
  await assert.rejects(
    validateVaultBackup(exported, { policy: POLICY, isPro: false, fileBytes: JSON.stringify(exported).length, pin: '000000' }),
    'a backup is useless without its original PIN',
  )
  await restoreVaultBackup(restored, { storage: globalThis.localStorage, scope: SCOPE })

  const back = await rows()
  assert.equal(back.length, 1, 'the backup is the only thing that brings a document back')
  assert.deepEqual(await unsealDoc(key, back[0]), DOC)
  assert.ok(globalThis.localStorage.getItem(metaKey()), 'and the lock comes back with it')
})

test('deleting the account wipes every document and the lock of that account only', async () => {
  await reinstall()
  const { key, meta } = await createVaultMeta('482913', ITER)
  await put(await sealDoc(key, DOC))
  globalThis.localStorage.setItem(metaKey(), JSON.stringify(meta))
  globalThis.localStorage.setItem(vaultKey(VAULT_KEY_NAMES.attempts, SCOPE), '{"fails":2}')
  assert.equal(await count(), 1)

  await wipeVault(SCOPE)

  assert.equal(await count(), 0, 'no document survives the wipe')
  assert.equal(globalThis.localStorage.getItem(metaKey()), null, 'the lock is gone with them')
  assert.equal(globalThis.localStorage.getItem(vaultKey(VAULT_KEY_NAMES.attempts, SCOPE)), null)
})
