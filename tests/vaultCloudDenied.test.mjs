// What the vault says when the server refuses the cloud copy.
//
// The published rules match the payload byte for byte, so a refusal is not the ordinary case: it is a
// session that is not the account that owns the vault, or a build pointed at another project. The thing
// that must never happen is that a refusal looks like "no connection", because then the person is told
// to check their Wi-Fi while the real cause is the account they are signed in with.
//
// The Firestore side is a fake that throws the same code the SDK throws. What is checked is what the
// module reports and what it keeps, not whether Firebase works.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  flushCloudQueue, pullCloudDocs, pullCloudLock, pushVaultDoc, pushVaultLock, queuedCount, setCloudEnabled,
} from '../src/utils/vaultCloud.js'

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

const A = 'accDeniedA'
const fresh = () => { globalThis.localStorage = memoryStorage(); setCloudEnabled(A, true) }

const ROW = { id: 'v_1', createdAt: 1, enc: { iv: 'aXY=', ct: 'Y3Q=' }, updatedAt: '2026-12-09T09:00:00.000Z' }
const LOCK = { salt: 'c2FsdA==', iterations: 1000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } }

const refusal = () => { const error = new Error('Missing or insufficient permissions.'); error.code = 'permission-denied'; return error }
const offline = () => { const error = new Error('network down'); error.code = 'unavailable'; return error }

// Every entry point of the fake throws, so whichever call the module makes first is the one that fails.
function apiThatThrows(make) {
  const boom = () => { throw make() }
  return {
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    runTransaction: async () => boom(),
    deleteDoc: async () => boom(),
    getDocs: async () => boom(),
    getDoc: async () => boom(),
  }
}

test('a refused upload is reported as a refusal, and the document is kept for a later try', async () => {
  fresh()
  const result = await pushVaultDoc({ uid: A, scope: A, row: ROW, api: apiThatThrows(refusal) })

  assert.equal(result.ok, false)
  assert.equal(result.reason, 'denied', 'a refusal was reported as something else')
  assert.equal(queuedCount(A), 1, 'the document was dropped instead of kept for a later try')
})

test('a network failure is still reported as queued, not as a refusal', async () => {
  fresh()
  const result = await pushVaultDoc({ uid: A, scope: A, row: ROW, api: apiThatThrows(offline) })

  assert.equal(result.reason, 'queued', 'an ordinary network failure was dressed up as a refusal')
  assert.equal(queuedCount(A), 1)
})

test('a refused lock is reported as a refusal', async () => {
  fresh()
  const result = await pushVaultLock({ uid: A, scope: A, meta: LOCK, api: apiThatThrows(refusal) })

  assert.equal(result.ok, false)
  assert.equal(result.reason, 'denied')
  assert.equal(queuedCount(A), 1, 'the lock was not kept for a later try')
})

test('the flush counts what the server refused and keeps it, so nothing is lost', async () => {
  fresh()
  await pushVaultDoc({ uid: A, scope: A, row: ROW, api: apiThatThrows(refusal) })
  assert.equal(queuedCount(A), 1)

  const flushed = await flushCloudQueue({ uid: A, scope: A, api: apiThatThrows(refusal) })

  assert.equal(flushed.denied, 1, 'the refusal was not counted')
  assert.equal(flushed.reason, 'denied')
  assert.equal(flushed.left, 1, 'the entry was dropped on a refusal')
  assert.equal(queuedCount(A), 1)
})

test('a flush over a network failure reports no refusal at all', async () => {
  fresh()
  await pushVaultDoc({ uid: A, scope: A, row: ROW, api: apiThatThrows(offline) })

  const flushed = await flushCloudQueue({ uid: A, scope: A, api: apiThatThrows(offline) })

  assert.equal(flushed.denied, undefined, 'a network failure was counted as a refusal')
  assert.equal(flushed.left, 1)
})

test('a refused read is named, instead of "could not reach the cloud"', async () => {
  fresh()
  const docs = await pullCloudDocs({ uid: A, scope: A, api: apiThatThrows(refusal) })
  const lock = await pullCloudLock({ uid: A, scope: A, api: apiThatThrows(refusal) })

  assert.equal(docs.ok, false)
  assert.equal(docs.reason, 'denied', 'a refused read was reported as unreachable')
  assert.equal(lock.reason, 'denied', 'a refused lock read was reported as unreachable')
})

test('a read over a network failure is still unreachable', async () => {
  fresh()
  const docs = await pullCloudDocs({ uid: A, scope: A, api: apiThatThrows(offline) })
  const lock = await pullCloudLock({ uid: A, scope: A, api: apiThatThrows(offline) })

  assert.equal(docs.reason, 'unreachable')
  assert.equal(lock.reason, 'unreachable')
})
