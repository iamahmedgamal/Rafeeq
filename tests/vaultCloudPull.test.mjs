// Pulling the cloud copy back down. Three promises are checked here: a document this device does not
// have arrives, a document it already has is never silently replaced, and a failed pull costs nothing
// because the local vault is complete before the pull starts.
//
// These run against a real IndexedDB (fake-indexeddb) and the real vault store, so the assertions are
// about what is in the store afterwards.
import 'fake-indexeddb/auto'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { vaultTransaction, VAULT_DOCUMENTS as DOCS } from '../src/utils/vaultStorage.js'
import { clearQueue, mergeCloudIntoVault, pullCloudDocs, pullCloudLock, setCloudEnabled } from '../src/utils/vaultCloud.js'

const A = 'uid-a', B = 'uid-b'
const sealed = (id, ct = 'Y2lwaGVy') => ({ id, createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct }, updatedAt: '2026-12-05T10:00:00.000Z' })

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    clear: () => map.clear(),
    key: i => [...map.keys()][i] ?? null,
    get size() { return map.size },
  }
}

function fakeRead({ docs = [], lock = null, fail = false } = {}) {
  return {
    calls: [],
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    getDocs: async ref => {
      if (fail) throw new Error('offline')
      return { docs: docs.map(row => ({ id: row.id, data: () => row })) }
    },
    getDoc: async ref => {
      if (fail) throw new Error('offline')
      return { exists: () => Boolean(lock), data: () => lock }
    },
  }
}

const rowsIn = scope => vaultTransaction(DOCS, 'readonly', s => s.getAll(), scope)
const putIn = (scope, row) => vaultTransaction(DOCS, 'readwrite', s => s.put(row), scope)
const clearStore = scope => vaultTransaction(DOCS, 'readwrite', s => s.clear(), scope)
const fresh = async scope => { globalThis.localStorage = memoryStorage(); clearQueue(scope); await clearStore(scope) }

test('a new device gets the documents the account already had in the cloud', async () => {
  await fresh(A); setCloudEnabled(A, true)
  const api = fakeRead({ docs: [sealed('v_1', 'b25l'), sealed('v_2', 'dHdv')] })
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api })
  assert.deepEqual({ ok: result.ok, added: result.added, same: result.same, conflicts: result.conflicts }, { ok: true, added: 2, same: 0, conflicts: 0 })
  const rows = await rowsIn(A)
  assert.deepEqual(rows.map(r => r.id).sort(), ['v_1', 'v_2'])
  assert.deepEqual(Object.keys(rows[0]).sort(), ['createdAt', 'enc', 'id', 'updatedAt'], 'only the sealed fields and their time are stored')
})

test('a document only this device has stays, and the cloud copies join it', async () => {
  await fresh(A); setCloudEnabled(A, true)
  await putIn(A, sealed('local_only', 'bG9jYWw='))
  const api = fakeRead({ docs: [sealed('v_1')] })
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api })
  assert.equal(result.added, 1)
  const rows = await rowsIn(A)
  assert.deepEqual(rows.map(r => r.id).sort(), ['local_only', 'v_1'])
})

test('the same document edited on two devices is left alone and counted, never overwritten', async () => {
  await fresh(A); setCloudEnabled(A, true)
  await putIn(A, sealed('v_1', 'bWluZQ=='))
  const api = fakeRead({ docs: [sealed('v_1', 'dGhlaXJz')] })
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api })
  assert.equal(result.conflicts, 1)
  assert.equal(result.added, 0)
  const [row] = await rowsIn(A)
  assert.equal(row.enc.ct, 'bWluZQ==', 'the copy in the hand is the one that stays')
})

test('an identical document is recognised and rewritten for nothing', async () => {
  await fresh(A); setCloudEnabled(A, true)
  await putIn(A, sealed('v_1'))
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1')] }) })
  assert.deepEqual({ added: result.added, same: result.same, conflicts: result.conflicts }, { added: 0, same: 1, conflicts: 0 })
})

test('a pull while the cloud copy is off, or with the network down, changes nothing and throws nothing', async () => {
  await fresh(A)
  const off = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1')] }) })
  assert.equal(off.ok, false)
  assert.equal(off.reason, 'off')
  assert.equal((await rowsIn(A)).length, 0)

  setCloudEnabled(A, true)
  const down = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ fail: true }) })
  assert.equal(down.ok, false)
  assert.equal(down.reason, 'unreachable')
  assert.equal((await rowsIn(A)).length, 0, 'a failed pull leaves the local vault exactly as it was')
})

test('a pull lands in one account only', async () => {
  await fresh(A); await clearStore(B)
  setCloudEnabled(A, true)
  await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1')] }) })
  assert.equal((await rowsIn(A)).length, 1)
  assert.equal((await rowsIn(B)).length, 0, 'the other account on this device sees none of it')
})

test('the lock comes down as the salt, the iterations and the verifier, and nothing else', async () => {
  await fresh(A); setCloudEnabled(A, true)
  const meta = { salt: 'c2FsdA==', iterations: 310000, verifier: { iv: 'aXY=', ct: 'dmVyaWZpZXI=' }, key: 'never', pin: '482913' }
  const found = await pullCloudLock({ uid: A, scope: A, api: fakeRead({ lock: meta }) })
  assert.equal(found.ok, true)
  assert.deepEqual(Object.keys(found.meta).sort(), ['iterations', 'salt', 'verifier'])
  assert.equal(JSON.stringify(found.meta).includes('482913'), false)

  const none = await pullCloudLock({ uid: A, scope: A, api: fakeRead({ lock: null }) })
  assert.deepEqual({ ok: none.ok, meta: none.meta }, { ok: true, meta: null })

  const broken = await pullCloudLock({ uid: A, scope: A, api: fakeRead({ lock: { salt: 'c2FsdA==' } }) })
  assert.equal(broken.ok, false)
  assert.equal(broken.reason, 'bad-lock')
})

test('a document that does not look sealed is dropped instead of written into the vault', async () => {
  await fresh(A); setCloudEnabled(A, true)
  const api = fakeRead({ docs: [{ id: 'v_plain', createdAt: 1, title: 'جوازي' }, sealed('v_ok')] })
  const pulled = await pullCloudDocs({ uid: A, scope: A, api })
  assert.deepEqual(pulled.docs.map(d => d.id), ['v_ok'])
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api })
  assert.equal(result.added, 1)
  assert.deepEqual((await rowsIn(A)).map(r => r.id), ['v_ok'])
})

test('the vault screen merges after an unlock, and never before the local vault is open', () => {
  const source = readFileSync('src/components/Vault.jsx', 'utf8')
  assert.ok(source.includes('mergeCloudIntoVault'), 'the merge is wired')
  const line = source.split('\n').find(text => text.includes('mergeCloudIntoVault('))
  assert.ok(line, 'the merge is called on the unlock path')
  assert.ok(line.includes('finishUnlock(k)'), 'the local vault opens on that same line')
  assert.ok(line.indexOf('finishUnlock(k)') < line.indexOf('mergeCloudIntoVault('), 'and the merge follows it')
})
