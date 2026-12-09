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
function fakeApi({ fail = false, cloud = {} } = {}) {
  const calls = []
  const write = (ref, data, options) => {
    calls.push({ op: 'set', path: ref.path, data, options })
    cloud[ref.path] = options && options.merge ? { ...(cloud[ref.path] || {}), ...data } : data
  }
  return {
    calls,
    cloud,
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    setDoc: async (ref, data, options) => {
      if (fail) throw new Error('network down')
      write(ref, data, options)
    },
    deleteDoc: async ref => {
      if (fail) throw new Error('network down')
      calls.push({ op: 'del', path: ref.path })
      delete cloud[ref.path]
    },
    // A transaction over the same fake state: one read of the document, then at most one write.
    runTransaction: async (db, run) => {
      if (fail) throw new Error('network down')
      return await run({
        get: async ref => {
          const data = cloud[ref.path]
          return { exists: () => Boolean(data), data: () => data }
        },
        set: (ref, data, options) => write(ref, data, options),
      })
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
  // it is removed instead of left standing next to an older copy. A document the cloud does not hold yet
  // has nothing to compare against, so it is created.
  await pushVaultDoc({ uid: A, row: { ...SEALED, id: 'v_2' }, scope: A, api })
  assert.equal('updatedAt' in api.calls[1].data, false)
  assert.deepEqual(api.calls[1].options, {}, 'the whole document is written, stale stamp included')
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
  // The tombstone goes first: a delete that only removed the cloud copy left every other phone holding a
  // document the person had been told was gone.
  assert.deepEqual(api.calls[0], { op: 'set', path: `users/${A}/vaultDeletes/v_1`, data: { id: 'v_1', deletedAt: done.deletedAt }, options: undefined })
  assert.match(done.deletedAt, /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/, 'the delete was not stamped with when it happened')
  assert.deepEqual(api.calls[1], { op: 'del', path: `users/${A}/vaultDocs/v_1` })

  const broken = fakeApi({ fail: true })
  const queued = await deleteVaultDoc({ uid: A, id: 'v_9', deletedAt: done.deletedAt, scope: A, api: broken })
  assert.equal(queued.reason, 'queued')
  assert.equal(queuedCount(A), 1, 'the failed delete was not queued')
  const working = fakeApi()
  const flushed = await flushCloudQueue({ uid: A, scope: A, api: working })
  assert.equal(flushed.sent, 1)
  assert.deepEqual(working.calls[0], { op: 'set', path: `users/${A}/vaultDeletes/v_9`, data: { id: 'v_9', deletedAt: done.deletedAt }, options: undefined },
    'the flush did not write the tombstone first')
  assert.deepEqual(working.calls[1], { op: 'del', path: `users/${A}/vaultDocs/v_9` })
})

test('the lock goes up with the salt, the iterations and the verifier, and nothing else', async () => {
  fresh(); setCloudEnabled(A, true)
  const api = fakeApi()
  const result = await pushVaultLock({ uid: A, meta: { ...META, key: 'should-never-leave', pin: '482913' }, scope: A, api })
  assert.equal(result.ok, true)
  const [call] = api.calls
  assert.equal(call.path, `users/${A}/vaultLock/lock`)
  assert.deepEqual(Object.keys(call.data).sort(), ['iterations', 'salt', 'updatedAt', 'verifier'])
  assert.equal(typeof call.data.updatedAt, 'string', 'the lock carries the moment the PIN changed')
  assert.equal(call.data.updatedAt.length <= 40, true)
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

test('an upload is refused when the cloud copy is newer, so a late flush cannot move it backwards', async () => {
  fresh(); setCloudEnabled(A, true)
  const path = `users/${A}/vaultDocs/v_1`
  const cloud = { [path]: { id: 'v_1', createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct: 'TkVXRVI=' }, updatedAt: '2026-12-06T10:00:00.000Z' } }
  const api = fakeApi({ cloud })
  // The edit made offline at 09:00, flushed after the other phone wrote at 10:00.
  const refused = await pushVaultDoc({ uid: A, row: { ...SEALED, enc: { iv: 'aXY=', ct: 'T0xERVI=' }, updatedAt: '2026-12-06T09:00:00.000Z' }, scope: A, api })
  assert.equal(refused.ok, false)
  assert.equal(refused.reason, 'conflict', 'the newer copy stays where it is')
  assert.equal(api.calls.length, 0, 'nothing was written')
  assert.equal(cloud[path].enc.ct, 'TkVXRVI=')
  assert.equal(queuedCount(A), 0, 'a refusal is not a retry')
})

test('a document with no time of its own never writes over a copy that has one', async () => {
  fresh(); setCloudEnabled(A, true)
  const path = `users/${A}/vaultDocs/v_1`
  const cloud = { [path]: { id: 'v_1', createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct: 'TkVXRVI=' }, updatedAt: '2026-12-05T09:00:00.000Z' } }
  const api = fakeApi({ cloud })
  const refused = await pushVaultDoc({ uid: A, row: SEALED, scope: A, api })
  assert.equal(refused.reason, 'conflict', 'no time on one side is ambiguous, not a licence to write')
  assert.equal(cloud[path].enc.ct, 'TkVXRVI=')
})

test('a strictly newer upload writes, and the same ciphertext is nothing to do', async () => {
  fresh(); setCloudEnabled(A, true)
  const path = `users/${A}/vaultDocs/v_1`
  const cloud = { [path]: { id: 'v_1', createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct: 'T0xERVI=' }, updatedAt: '2026-12-06T09:00:00.000Z' } }
  const api = fakeApi({ cloud })
  const wrote = await pushVaultDoc({ uid: A, row: { ...SEALED, enc: { iv: 'aXY=', ct: 'TkVXRVI=' }, updatedAt: '2026-12-06T10:00:00.000Z' }, scope: A, api })
  assert.equal(wrote.ok, true)
  assert.equal(cloud[path].enc.ct, 'TkVXRVI=')
  const again = await pushVaultDoc({ uid: A, row: { ...SEALED, enc: { iv: 'aXY=', ct: 'TkVXRVI=' }, updatedAt: '2026-12-06T10:00:00.000Z' }, scope: A, api })
  assert.equal(again.ok, true, 'the same content is not a conflict')
  assert.equal(api.calls.length, 1, 'and it is not written a second time')
})

test('a queued offline edit is refused at flush when the cloud copy moved on', async () => {
  fresh(); setCloudEnabled(A, true)
  const broken = fakeApi({ fail: true })
  await pushVaultDoc({ uid: A, row: { ...SEALED, updatedAt: '2026-12-06T09:00:00.000Z' }, scope: A, api: broken })
  assert.equal(queuedCount(A), 1, 'the offline edit is waiting')
  const path = `users/${A}/vaultDocs/v_1`
  const cloud = { [path]: { id: 'v_1', createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct: 'TkVXRVI=' }, updatedAt: '2026-12-06T10:00:00.000Z' } }
  const working = fakeApi({ cloud })
  const flushed = await flushCloudQueue({ uid: A, scope: A, api: working })
  assert.deepEqual({ sent: flushed.sent, left: flushed.left, conflicts: flushed.conflicts }, { sent: 0, left: 0, conflicts: 1 })
  assert.equal(queuedCount(A), 0, 'the refusal is not kept for ever')
  assert.equal(cloud[path].enc.ct, 'TkVXRVI=', 'the newer cloud copy is untouched')
})

test('a stale lock does not replace a newer one, and an old lock with no time never blocks a PIN change', async () => {
  fresh(); setCloudEnabled(A, true)
  const path = `users/${A}/vaultLock/lock`
  // A lock written by another phone after this one, which is what a late flush must not overwrite.
  const later = fakeApi({ cloud: { [path]: { ...META, updatedAt: '2030-01-01T00:00:00.000Z' } } })
  const refused = await pushVaultLock({ uid: A, meta: META, scope: A, api: later })
  assert.equal(refused.ok, false)
  assert.equal(refused.reason, 'conflict')
  assert.equal(later.calls.length, 0, 'the newer lock stays')
  // A lock from a build before the field existed is stale by definition, so it must not trap a PIN change.
  const old = fakeApi({ cloud: { [path]: { ...META } } })
  const written = await pushVaultLock({ uid: A, meta: META, scope: A, api: old })
  assert.equal(written.ok, true, 'an untimed lock is replaced rather than blocking the change')
  assert.equal(old.calls.length, 1)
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
