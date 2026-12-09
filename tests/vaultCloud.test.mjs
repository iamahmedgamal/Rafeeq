// The cloud copy of the vault is upload only, opt-in, and it may never get in the way of a local save.
// These tests hold it to the three promises that matter: nothing goes up unless the person turned it
// on, what goes up is ciphertext and nothing else, and a network failure costs the person nothing
// because the document is still on the device and the upload is queued.
//
// The Firestore side is a fake here on purpose. What is being checked is the shape of the write and
// what happens when it fails, not whether Firebase works.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  MAX_CLOUD_DOC_BYTES, clearQueue, cloudEnabled, cloudUidFor, deleteVaultDoc, flushCloudQueue,
  planCloudDoc, planCloudLock, pushVaultDoc, pushVaultLock, queuedCount, setCloudEnabled,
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

// The fake records the exact path and payload of every write, so a test can assert that no readable
// field ever left the device.
function fakeApi({ fail = false } = {}) {
  const calls = []
  return {
    calls,
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    setDoc: async (ref, data, options) => {
      if (fail) throw new Error('network down')
      calls.push({ op: 'set', path: ref.path, data, options })
    },
    deleteDoc: async ref => {
      if (fail) throw new Error('network down')
      calls.push({ op: 'del', path: ref.path })
    },
  }
}

const SEALED = { id: 'v_1', createdAt: 1_700_000_000_000, enc: { iv: 'aXYtYnl0ZXM=', ct: 'Y2lwaGVydGV4dA==' } }
const PLAIN = { id: 'v_2', createdAt: 1_700_000_000_001, cat: 'جواز سفر', title: 'جوازي', images: ['data:image/jpeg;base64,AAAA'] }
const META = { salt: 'c2FsdA==', iterations: 310000, verifier: { iv: 'aXY=', ct: 'dmVyaWZpZXI=' } }
const A = 'uid-a', B = 'uid-b'

const fresh = () => { globalThis.localStorage = memoryStorage(); clearQueue(A); clearQueue(B) }

test('nothing is uploaded until the person turns it on', async () => {
  fresh()
  const api = fakeApi()
  assert.equal(cloudEnabled(A), false, 'the cloud copy is off by default')
  const off = await pushVaultDoc({ uid: A, row: SEALED, scope: A, api })
  assert.deepEqual(off, { ok: false, reason: 'off' })
  const del = await deleteVaultDoc({ uid: A, id: SEALED.id, scope: A, api })
  assert.equal(del.reason, 'off')
  assert.equal(api.calls.length, 0, 'nothing reached the network while it was off')
  setCloudEnabled(A, true)
  assert.equal(cloudEnabled(A), true)
  assert.equal(cloudEnabled(B), false, 'turning it on for one account leaves the other alone')
  setCloudEnabled(A, false)
  assert.equal(cloudEnabled(A), false)
})

test('a sealed document goes up as ciphertext, at its own path, with no readable field', async () => {
  fresh(); setCloudEnabled(A, true)
  const api = fakeApi()
  const result = await pushVaultDoc({ uid: A, row: SEALED, scope: A, api, now: 1_700_000_100_000 })
  assert.equal(result.ok, true)
  assert.equal(api.calls.length, 1)
  const [call] = api.calls
  assert.equal(call.op, 'set')
  assert.equal(call.path, `users/${A}/vaultDocs/v_1`)
  assert.deepEqual(Object.keys(call.data).sort(), ['createdAt', 'enc', 'id'])
  assert.deepEqual(call.data.enc, SEALED.enc)
  assert.equal('updatedAt' in call.data, false, 'a row with no time of its own is not stamped with the moment of upload')
  assert.equal(JSON.stringify(call.data).includes('جواز'), false, 'no title in the clear')
})

test('a document that says when it was written uploads that time, and a timeless one is written whole', async () => {
  fresh(); setCloudEnabled(A, true)
  const api = fakeApi()
  await pushVaultDoc({ uid: A, row: { ...SEALED, updatedAt: '2026-12-05T09:00:00.000Z' }, scope: A, api })
  assert.equal(api.calls[0].data.updatedAt, '2026-12-05T09:00:00.000Z', 'the document own time is the one that goes up')
  assert.deepEqual(api.calls[0].options, { merge: true })
  // A row with no time of its own is written as the whole document, so a time an older build invented for
  // it is removed instead of left standing next to an older copy.
  await pushVaultDoc({ uid: A, row: SEALED, scope: A, api })
  assert.equal('updatedAt' in api.calls[1].data, false)
  assert.deepEqual(api.calls[1].options, {}, 'the whole document replaces the copy, stale stamp included')
})

test('a document that was never sealed is refused, and so is one too big for a Firestore document', async () => {
  fresh(); setCloudEnabled(A, true)
  const api = fakeApi()
  const plain = await pushVaultDoc({ uid: A, row: PLAIN, scope: A, api })
  assert.deepEqual(plain, { ok: false, reason: 'not-sealed' })
  assert.equal(api.calls.length, 0, 'a plain document never leaves the device')

  const huge = { id: 'v_big', createdAt: 1, enc: { iv: 'aXY=', ct: 'x'.repeat(MAX_CLOUD_DOC_BYTES) } }
  const tooBig = await pushVaultDoc({ uid: A, row: huge, scope: A, api })
  assert.equal(tooBig.ok, false)
  assert.equal(tooBig.reason, 'too-large')
  assert.ok(tooBig.bytes > MAX_CLOUD_DOC_BYTES)
  assert.equal(api.calls.length, 0, 'a document over the ceiling is not even attempted')
  assert.equal(planCloudDoc(SEALED).ok, true)
})

test('a guest and an anonymous session have no account to upload under', async () => {
  fresh(); setCloudEnabled('local', true)
  const api = fakeApi()
  assert.equal(cloudUidFor('local'), '', 'a guest scope is not a uid')
  const guest = await pushVaultDoc({ uid: '', row: SEALED, scope: 'local', api })
  assert.equal(guest.reason, 'not-signed-in')
  const anonymous = await pushVaultDoc({ uid: '', row: SEALED, scope: '', api })
  assert.equal(anonymous.reason, 'not-signed-in')
  assert.equal(api.calls.length, 0)
})

test('a failed upload costs nothing: the document is queued and sent on the next flush', async () => {
  fresh(); setCloudEnabled(A, true)
  const broken = fakeApi({ fail: true })
  const failed = await pushVaultDoc({ uid: A, row: SEALED, scope: A, api: broken })
  assert.equal(failed.ok, false)
  assert.equal(failed.reason, 'queued')
  assert.equal(queuedCount(A), 1, 'the upload is waiting')

  const working = fakeApi()
  const flushed = await flushCloudQueue({ uid: A, scope: A, api: working })
  assert.deepEqual({ ok: flushed.ok, sent: flushed.sent, left: flushed.left }, { ok: true, sent: 1, left: 0 })
  assert.equal(working.calls.length, 1)
  assert.equal(working.calls[0].path, `users/${A}/vaultDocs/v_1`)
  assert.equal(queuedCount(A), 0, 'the queue is empty once it lands')
})

test('saving the same document three times offline uploads it once', async () => {
  fresh(); setCloudEnabled(A, true)
  const broken = fakeApi({ fail: true })
  for (const ct of ['b25l', 'dHdv', 'dGhyZWU=']) {
    await pushVaultDoc({ uid: A, row: { ...SEALED, enc: { iv: 'aXY=', ct } }, scope: A, api: broken })
  }
  assert.equal(queuedCount(A), 1, 'one entry per document, the newest one')
  const working = fakeApi()
  await flushCloudQueue({ uid: A, scope: A, api: working })
  assert.equal(working.calls.length, 1)
  assert.equal(working.calls[0].data.enc.ct, 'dGhyZWU=', 'the newest version is the one that goes up')
})

test('a delete reaches the cloud copy, and a failed delete is queued too', async () => {
  fresh(); setCloudEnabled(A, true)
  const api = fakeApi()
  const done = await deleteVaultDoc({ uid: A, id: 'v_1', scope: A, api })
  assert.equal(done.ok, true)
  assert.deepEqual(api.calls[0], { op: 'del', path: `users/${A}/vaultDocs/v_1` })

  const broken = fakeApi({ fail: true })
  const queued = await deleteVaultDoc({ uid: A, id: 'v_9', scope: A, api: broken })
  assert.equal(queued.reason, 'queued')
  const working = fakeApi()
  const flushed = await flushCloudQueue({ uid: A, scope: A, api: working })
  assert.equal(flushed.sent, 1)
  assert.deepEqual(working.calls[0], { op: 'del', path: `users/${A}/vaultDocs/v_9` })
})

test('the lock goes up with the salt, the iterations and the verifier, and nothing else', async () => {
  fresh(); setCloudEnabled(A, true)
  const api = fakeApi()
  const result = await pushVaultLock({ uid: A, meta: { ...META, key: 'should-never-leave', pin: '482913' }, scope: A, api })
  assert.equal(result.ok, true)
  const [call] = api.calls
  assert.equal(call.path, `users/${A}/vaultLock/lock`)
  assert.deepEqual(Object.keys(call.data).sort(), ['iterations', 'salt', 'verifier'])
  assert.equal(JSON.stringify(call.data).includes('should-never-leave'), false, 'no key in the lock')
  assert.equal(JSON.stringify(call.data).includes('482913'), false, 'no PIN in the lock')
  assert.equal(planCloudLock({ salt: 'c2FsdA==', iterations: 310000 }).reason, 'bad-lock')
})

test('the queue belongs to one account: a failure on one device scope never uploads under another', async () => {
  fresh(); setCloudEnabled(A, true); setCloudEnabled(B, true)
  const broken = fakeApi({ fail: true })
  await pushVaultDoc({ uid: A, row: SEALED, scope: A, api: broken })
  assert.equal(queuedCount(A), 1)
  assert.equal(queuedCount(B), 0)
  const other = fakeApi()
  const flushed = await flushCloudQueue({ uid: B, scope: B, api: other })
  assert.equal(flushed.sent, 0, 'account B had nothing to send')
  assert.equal(other.calls.length, 0)
  assert.equal(queuedCount(A), 1, 'and account A still has its own upload waiting')
})

test('a flush while the cloud copy is off sends nothing and keeps the queue', async () => {
  fresh()
  const api = fakeApi()
  const flushed = await flushCloudQueue({ uid: A, scope: A, api })
  assert.equal(flushed.reason, 'off')
  assert.equal(api.calls.length, 0)
})

test('the vault screen wires the three writes, and none of them is awaited inside the save path', () => {
  const source = readFileSync('src/components/Vault.jsx', 'utf8')
  assert.match(source, /from '\.\.\/utils\/vaultCloud'/, 'the vault screen imports the cloud module')
  for (const call of ['pushVaultDoc', 'deleteVaultDoc', 'pushVaultLock', 'flushCloudQueue']) {
    assert.ok(source.includes(call), `${call} is wired`)
  }
  const save = source.slice(source.indexOf('const saveDocBody'), source.indexOf('const deleteDoc'))
  assert.equal(/await\s+pushVaultDoc/.test(save), false, 'a save never waits on the upload')
  assert.ok(save.indexOf('await saveManagedDocument') < save.indexOf('pushVaultDoc('), 'the local write happens first')
})
