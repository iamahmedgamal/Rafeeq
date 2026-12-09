// A delete has to survive a connection that is not there.
//
// The screen saves the delete on the device and then calls tombstoneNow() without waiting: if that
// write fails, the row is gone from this phone and still on the account, and the next sync reads it
// back. These tests take the failure path directly: noteDeletedEntry() against an api whose setDoc
// throws, then the ordinary runUserDataSync() upgrade path, and they read the local key the way the
// screen reads it.

import test from 'node:test'
import assert from 'node:assert/strict'
import { documentIdFor, toDocument } from '../src/utils/userSync.js'
import { runUserDataSync, SYNC_RETRY_MS } from '../src/utils/userDataSyncRunner.js'
import { noteDeletedEntry } from '../src/utils/syncDeletion.js'
import { BASKET_ADOPTED_KEY } from '../src/utils/basketAdoption.js'

const PENDING_KEY = 'rfq_pending_deletions'

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    value: (key) => {
      const raw = map.get(key)
      return raw == null ? undefined : JSON.parse(raw)
    },
  }
}

function fakeFirestore(remote = {}) {
  const commits = []
  const collectionOf = (path) => path.split('/').slice(0, 3).join('/')
  const docIdOf = (path) => path.split('/').pop()
  const apply = (path, data) => {
    const collection = collectionOf(path)
    const list = remote[collection] || (remote[collection] = [])
    const id = docIdOf(path)
    const existing = list.find((item) => item.id === id)
    if (existing) existing.data = { ...existing.data, ...data }
    else list.push({ id, data: { ...data } })
  }
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => {
      let pending = []
      return {
        set(ref, data) { pending.push({ path: ref.path, data }) },
        async commit() {
          commits.push(...pending)
          for (const write of pending) apply(write.path, write.data)
          pending = []
        },
      }
    },
    setDoc: async (ref, data) => {
      commits.push({ path: ref.path, data })
      apply(ref.path, data)
    },
  }
  return { api, commits, remote }
}

// The phone is offline: every write throws, and reads work.
const offlineApi = () => ({
  doc: (db, ...path) => ({ path: path.join('/') }),
  setDoc: async () => { throw new Error('offline') },
})

const account = { uid: 'uid-ahmed', isAnonymous: false }
const AT = '2026-12-09T06:00:00.000Z'
const at = (iso) => Date.parse(iso)

const basketRow = (svc, name, fee = 0) => ({ k: `${svc}.x`, svc, name, v: null, fee, feePicked: false })
const basketDocument = (row) => {
  const entry = { ...row, sourceKey: 'rfq_trips' }
  const id = documentIdFor('expenses', entry)
  return { id, documentId: id, ...toDocument('expenses', entry, { uid: account.uid, deviceId: 'phone', now: '2026-12-01T10:00:00.000Z' }) }
}
const stored = (document) => ({ id: document.id, data: document })
const basketId = (row) => documentIdFor('expenses', { ...row, sourceKey: 'rfq_trips' })
const documentAt = (remote, id) => (remote['users/uid-ahmed/expenses'] || []).find((item) => item.id === id)
const writesAt = (commits, id) => commits.filter((commit) => commit.path.endsWith(`/${id}`))

test('a delete that could not reach the account is not lost, and lands on the next sync', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const removed = basketRow('passport', 'جواز سفر')
  // The basket's one-time cleanup is already done on this phone, so what this test measures is the
  // delete queue and nothing else.
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept]), [BASKET_ADOPTED_KEY]: '1' })
  const { api, commits, remote } = fakeFirestore({
    'users/uid-ahmed/expenses': [stored(basketDocument(kept)), stored(basketDocument(removed))],
  })

  const failed = await noteDeletedEntry('expenses', { ...removed, sourceKey: 'rfq_trips' }, { user: account, db: {}, storage, api: offlineApi(), now: AT })
  assert.equal(failed.ok, false)
  assert.equal(failed.reason, 'queued', 'the delete waits instead of disappearing')
  assert.equal(storage.value(PENDING_KEY).length, 1, 'and it is written on the device')
  assert.equal(documentAt(remote, basketId(removed)).data.deleted === true, false, 'the account still holds the row')

  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.equal(result.pendingDeletions.flushed, 1, 'the sync sends the delete it was holding')
  assert.equal(writesAt(commits, basketId(removed)).filter((commit) => commit.data.deleted === true).length, 1, 'one tombstone at that row')
  assert.equal(documentAt(remote, basketId(removed)).data.deleted, true, 'the account no longer holds it')
  assert.deepEqual(storage.value('rfq_trips'), [kept], 'and it does not come back on this screen')
  assert.equal(storage.value(PENDING_KEY).length, 0, 'the queue is empty again')
})

test('a delete that fails again stays queued instead of being dropped', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const removed = basketRow('passport', 'جواز سفر')
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept]), [BASKET_ADOPTED_KEY]: '1' })
  const { api, commits, remote } = fakeFirestore({
    'users/uid-ahmed/expenses': [stored(basketDocument(kept)), stored(basketDocument(removed))],
  })
  await noteDeletedEntry('expenses', { ...removed, sourceKey: 'rfq_trips' }, { user: account, db: {}, storage, api: offlineApi(), now: AT })

  // A sync that still cannot write: the queue survives it.
  const offlineSync = { doc: offlineApi().doc, collection: api.collection, getDocs: async () => { throw new Error('offline') }, writeBatch: () => { throw new Error('offline') }, setDoc: offlineApi().setDoc }
  const first = await runUserDataSync({ user: account, storage, db: {}, api: offlineSync, now: at(AT) })
  assert.equal(Boolean(first.unreachable), true, 'the day stays unmarked, so the next open tries again')
  assert.equal(first.pendingDeletions.remaining, 1, 'still queued after a sync that could not write')
  assert.equal(storage.value(PENDING_KEY).length, 1, 'and still on the device')
  assert.equal(documentAt(remote, basketId(removed)).data.deleted === true, false, 'the account still holds the row')

  // The next sync reaches the account. A failed pass holds the next attempt off for its retry window, so the
  // second attempt is one window later rather than a second later.
  const second = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) + SYNC_RETRY_MS })
  assert.equal(second.pendingDeletions.flushed, 1)
  assert.equal(documentAt(remote, basketId(removed)).data.deleted, true, 'the row is gone from the account')
  assert.equal(storage.value(PENDING_KEY).length, 0, 'and the queue is empty')
  assert.deepEqual(storage.value('rfq_trips'), [kept])
})

test('the same row deleted twice is one queued delete, not two', async () => {
  const removed = basketRow('passport', 'جواز سفر')
  const storage = memoryStorage({ rfq_trips: '[]' })
  const entry = { ...removed, sourceKey: 'rfq_trips' }
  await noteDeletedEntry('expenses', entry, { user: account, db: {}, storage, api: offlineApi(), now: AT })
  await noteDeletedEntry('expenses', entry, { user: account, db: {}, storage, api: offlineApi(), now: AT })
  assert.equal(storage.value(PENDING_KEY).length, 1, 'one entry per document')
})
