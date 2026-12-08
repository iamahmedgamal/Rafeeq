import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isSyncAccount, syncDocumentId, syncCollectionPath, readUserCollection,
  writeUserEntries, tombstoneEntry, syncDeviceData, MAX_BATCH,
} from '../src/utils/userSyncStore.js'
import { SYNC_COLLECTIONS, LOCAL_SOURCES } from '../src/utils/userSync.js'

// A stand-in for firebase/firestore that records what would have been sent. The point of the fake
// is that the shape of every write is checked here, in node, without a network or an emulator.
function fakeFirestore(remote = {}) {
  const commits = []
  let pending = []
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => ({
      set(ref, data, options) { pending.push({ path: ref.path, data, options }) },
      async commit() { commits.push(pending); pending = [] },
    }),
    setDoc: async (ref, data, options) => { commits.push([{ path: ref.path, data, options }]) },
  }
  return { api, commits }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const anonymous = { uid: 'uid-anon', isAnonymous: true }

test('an anonymous session is not an account and is never written to', async () => {
  assert.equal(isSyncAccount(account), true)
  assert.equal(isSyncAccount(anonymous), false)
  assert.equal(isSyncAccount(null), false)
  const { api, commits } = fakeFirestore()
  const result = await syncDeviceData({ db: {}, storage: { getItem: () => null }, user: anonymous, api })
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'not-signed-in')
  assert.equal(commits.length, 0)
})

test('a read without a signed-in user answers empty instead of signing in', async () => {
  const { api } = fakeFirestore()
  const result = await readUserCollection({ db: {}, uid: '', collection: 'expenses', api })
  assert.equal(result.ok, false)
  assert.deepEqual(result.entries, [])
})

test('everything lands under the user and nothing lands anywhere else', async () => {
  assert.equal(syncCollectionPath('uid-ahmed', 'expenses'), 'users/uid-ahmed/expenses')
  const { api, commits } = fakeFirestore()
  await writeUserEntries({
    db: {}, uid: 'uid-ahmed', collection: 'expenses', deviceId: 'phone',
    entries: [{ id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات' }],
    now: '2026-12-05T10:00:00.000Z', api,
  })
  assert.equal(commits.length, 1)
  assert.equal(commits[0].length, 1)
  assert.equal(commits[0][0].path, 'users/uid-ahmed/expenses/expenses_e1')
  assert.equal(commits[0][0].data.owner, 'uid-ahmed')
  assert.equal(commits[0][0].data.collection, 'expenses')
  assert.equal(commits[0][0].data.deleted, false)
  assert.equal(commits[0][0].data.deviceId, 'phone')
})

test('the same entry typed on two devices is one document', () => {
  const phone = { date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }
  const tablet = { date: '2026-12-05', amount: '45.00', category: ' مواصلات ', note: 'مترو ' }
  assert.equal(syncDocumentId('expenses', phone), syncDocumentId('expenses', tablet))
})

test('an entry that carries a local id keeps it, so an edit updates the document in place', () => {
  const before = { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات' }
  const after = { id: 'e1', date: '2026-12-05', amount: 60, category: 'مواصلات' }
  assert.equal(syncDocumentId('expenses', before), syncDocumentId('expenses', after))
})

test('a document id survives an id that firestore would reject', () => {
  const id = syncDocumentId('expenses', { id: 'a/b c#d', date: '2026-12-05', amount: 1 })
  assert.match(id, /^expenses_[A-Za-z0-9_-]+$/)
  assert.equal(id.includes('/'), false)
})

test('a delete is a tombstone at the same document id, never a removal', async () => {
  const { api, commits } = fakeFirestore()
  // The record's own id is what the document id is built from, so the fixture carries it: without it
  // the upload and the tombstone are not provably the same document.
  const entry = { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }
  await writeUserEntries({ db: {}, uid: 'uid-ahmed', collection: 'expenses', entries: [entry], api })
  await tombstoneEntry({ db: {}, uid: 'uid-ahmed', collection: 'expenses', entry, now: '2026-12-05T11:00:00.000Z', api })
  const live = commits[0][0]
  const dead = commits[1][0]
  assert.equal(dead.path, live.path)
  assert.equal(dead.path, 'users/uid-ahmed/expenses/expenses_e1')
  assert.equal(dead.data.deleted, true)
  assert.equal(dead.data.deletedAt, '2026-12-05T11:00:00.000Z')
  // The write replaces the document, so the fields the record had are gone and not merely hidden.
  assert.equal(dead.options, undefined, 'a tombstone must replace the document, not merge into it')
  for (const field of ['id', 'date', 'amount', 'category', 'note']) {
    assert.equal(typeof dead.data[field], 'undefined', field + ' must not survive the delete')
  }
})

test('a long import is split into batches a commit can carry', async () => {
  const { api, commits } = fakeFirestore()
  const entries = Array.from({ length: MAX_BATCH + 25 }, (_, index) => ({ id: `e${index}`, date: '2026-12-05', amount: index }))
  const result = await writeUserEntries({ db: {}, uid: 'uid-ahmed', collection: 'expenses', entries, api })
  assert.equal(result.written, MAX_BATCH + 25)
  assert.equal(commits.length, 2)
  assert.equal(commits[0].length, MAX_BATCH)
  assert.equal(commits[1].length, 25)
})

test('the first sign-in uploads only what the account is missing and names what stays on the device', async () => {
  const remote = {
    'users/uid-ahmed/expenses': [
      // Every document the app writes names the local key it came from: toDocument() stamps sourceKey.
      // One collection carries several sources (the manual log, the monthly history, the transit log,
      // the trip log), and a document that names no source is an expense-log document by the planner's
      // own rule for documents written before a key was named. So a document with no sourceKey is not
      // the same record as a month-history entry, even when the day and the amount are the same, and
      // the fixture says which key it came from because that is what the app actually writes.
      { id: 'expenses_fp_x', data: { date: '2026-11-01', amount: 30, category: 'أكل', note: '', sourceKey: 'rfq_household_budget_history', updatedAt: '2026-11-01T10:00:00.000Z' } },
    ],
  }
  const { api, commits } = fakeFirestore(remote)
  const values = {
    rfq_household_budget_history: JSON.stringify([
      { id: 'e1', date: '2026-11-01', amount: 30, category: 'أكل', note: '' },
      { id: 'e2', date: '2026-11-02', amount: 60, category: 'أكل', note: '' },
    ]),
    rfq_khatmah_done: JSON.stringify({ '2026-11-01': true, '2026-11-02': false }),
    rfq_theme: 'dark',
    rfq_permissions: JSON.stringify({ notifications: true }),
  }
  const storage = { getItem: (key) => (key in values ? values[key] : null) }
  const result = await syncDeviceData({ db: {}, storage, user: account, deviceId: 'phone', now: '2026-12-05T10:00:00.000Z', api })
  assert.equal(result.ok, true)
  assert.equal(result.written, 2)
  assert.equal(result.skippedCount, 1)
  assert.deepEqual(result.uploadedKeys.sort(), ['rfq_household_budget_history', 'rfq_khatmah_done'])
  assert.equal(result.deviceOnlyKeys.includes('rfq_theme'), false)
  const written = commits.flat()
  assert.equal(written.every((item) => item.path.startsWith('users/uid-ahmed/')), true)
  assert.equal(written.some((item) => JSON.stringify(item.data).includes('dark')), false)
})

test('a document written before sourceKey existed is recognised by its document id, not uploaded twice', async () => {
  // The other half of the rule above: a real account from before sourceKey existed holds the same
  // record under the document id the entry's own id produces. The planner matches on documentId as
  // well as on the fingerprint, so that document is recognised and nothing is written again.
  const remote = {
    'users/uid-ahmed/expenses': [
      { id: 'expenses_e1', data: { date: '2026-11-01', amount: 30, category: 'أكل', note: '', updatedAt: '2026-11-01T10:00:00.000Z' } },
    ],
  }
  const { api, commits } = fakeFirestore(remote)
  const values = {
    rfq_household_budget_history: JSON.stringify([{ id: 'e1', date: '2026-11-01', amount: 30, category: 'أكل', note: '' }]),
  }
  const storage = { getItem: (key) => (key in values ? values[key] : null) }
  const result = await syncDeviceData({ db: {}, storage, user: account, deviceId: 'phone', now: '2026-12-05T10:00:00.000Z', api })
  assert.equal(result.ok, true)
  assert.equal(result.written, 0, 'the account already holds this record')
  assert.equal(result.skippedCount, 1)
  assert.equal(commits.length, 0)
})

test('a signed-in device with nothing local writes nothing and still reports the boundary', async () => {
  const { api, commits } = fakeFirestore()
  const result = await syncDeviceData({ db: {}, storage: { getItem: () => null }, user: account, api })
  assert.equal(result.ok, true)
  assert.equal(result.written, 0)
  assert.equal(commits.length, 0)
  assert.deepEqual([...result.deviceOnlyKeys].sort(), LOCAL_SOURCES.map((source) => source.key).sort(),
    'every local key is named, not just counted')
})

test('the keys that stay on the device are named, not just counted', async () => {
  const { api } = fakeFirestore()
  const values = {
    rfq_household_budget_history: JSON.stringify([{ id: 'e1', date: '2026-11-01', amount: 30, category: 'أكل', note: '' }]),
  }
  const storage = { getItem: (key) => (key in values ? values[key] : null) }
  const result = await syncDeviceData({ db: {}, storage, user: account, deviceId: 'phone', now: '2026-12-05T10:00:00.000Z', api })
  const expected = LOCAL_SOURCES.map((source) => source.key).filter((key) => key !== 'rfq_household_budget_history')
  assert.deepEqual([...result.deviceOnlyKeys].sort(), expected.sort(),
    'the key that went up is not named as staying behind, and every other key is')
})

test('a read hands back two ids on purpose: id for the record, documentId for the document the account holds', async () => {
  const remote = {
    'users/uid-ahmed/khatma': [{ id: 'khatma_fp_1', data: { date: '2026-11-01', deleted: false } }],
  }
  const { api } = fakeFirestore(remote)
  const result = await readUserCollection({ db: {}, uid: 'uid-ahmed', collection: SYNC_COLLECTIONS.khatma, api })
  assert.equal(result.ok, true)
  // documentId is the document's own id, kept beside the record's id: the planner recognises a
  // tombstone by documentId, and a record that carries its own id keeps it. It is part of what a read
  // returns deliberately, not an accident of spreading the snapshot, so it is asserted here.
  assert.deepEqual(result.entries, [{ id: 'khatma_fp_1', documentId: 'khatma_fp_1', date: '2026-11-01', deleted: false }])
})
