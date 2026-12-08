import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tombstoneEntry, TOMBSTONE_FIELDS } from '../src/utils/userSyncStore.js'
import { planRestore } from '../src/utils/userRestore.js'
import { planImport, SYNC_COLLECTIONS } from '../src/utils/userSync.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

// A Firestore that behaves like the real one for the only thing this test is about: setDoc with
// {merge:true} keeps the fields already in the document, and setDoc without it replaces them. The
// fake used by the other tests records what was passed in, which cannot tell a delete that clears the
// document from a delete that flags it.
function statefulFirestore(seed = {}) {
  const documents = new Map(Object.entries(seed))
  const api = {
    doc: (db, ...path) => ({ path: path.join('/') }),
    setDoc: async (ref, data, options = {}) => {
      const before = options && options.merge ? (documents.get(ref.path) || {}) : {}
      documents.set(ref.path, { ...before, ...data })
    },
  }
  return { api, documents }
}

const uid = 'uid-ahmed'
const path = 'users/uid-ahmed/expenses/expenses_e1'
const storedExpense = {
  id: 'e1',
  date: '2026-12-05',
  amount: 45,
  category: 'مواصلات',
  note: 'مترو العتبة',
  owner: uid,
  collection: 'expenses',
  createdAt: '2026-12-05T09:00:00.000Z',
  updatedAt: '2026-12-05T09:00:00.000Z',
  deviceId: 'dev_a',
  deleted: false,
}

test('after a delete the document holds the bookkeeping and nothing of the record', async () => {
  const { api, documents } = statefulFirestore({ [path]: { ...storedExpense } })
  const result = await tombstoneEntry({
    db: {}, uid, collection: 'expenses', entry: { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو العتبة' },
    deviceId: 'dev_b', now: '2026-12-08T20:00:00.000Z', api,
  })
  assert.equal(result.ok, true)
  const after = documents.get(path)
  assert.equal(after.deleted, true)
  assert.equal(after.deletedAt, '2026-12-08T20:00:00.000Z')
  assert.equal(after.deviceId, 'dev_b')
  // The point of the fix: a privacy claim about deleted data has to be true.
  for (const field of ['id', 'date', 'amount', 'category', 'note', 'createdAt']) {
    assert.equal(typeof after[field], 'undefined', field + ' must be gone from Firestore, not just hidden')
  }
  assert.deepEqual(Object.keys(after).sort(), [...TOMBSTONE_FIELDS].sort())
})

test('a merge would have kept them, which is what the old write did', async () => {
  const { api, documents } = statefulFirestore({ [path]: { ...storedExpense } })
  await api.setDoc({ path }, { deleted: true }, { merge: true })
  assert.equal(documents.get(path).note, 'مترو العتبة', 'merge keeps the record: this is the behaviour the fix removes')
})

test('the cleared tombstone still reads as a delete everywhere it is read', async () => {
  const { api, documents } = statefulFirestore({ [path]: { ...storedExpense } })
  await tombstoneEntry({
    db: {}, uid, collection: 'expenses', entry: { id: 'e1' }, deviceId: 'dev_b', now: '2026-12-08T20:00:00.000Z', api,
  })
  const after = documents.get(path)
  const remote = { ...after, documentId: 'expenses_e1' }
  // Nothing is restored from it, and the device that still holds the entry does not upload it again.
  assert.deepEqual(planRestore({ [SYNC_COLLECTIONS.expenses]: [remote] }, { getItem: () => null, setItem: () => {} }).writes, [])
  const stillHeld = [{ id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو العتبة', sourceKey: 'rfq_expenses_v1' }]
  assert.equal(planImport(SYNC_COLLECTIONS.expenses, stillHeld, [remote]).toWrite.length, 0)
})

test('nothing in the tombstone write asks Firestore to merge', () => {
  const src = read('../src/utils/userSyncStore.js')
  const fn = src.split('export async function tombstoneEntry(')[1].split('// The first sign-in')[0]
  assert.ok(!/merge\s*:\s*true/.test(fn), 'a merge option keeps the deleted fields in the document')
  assert.ok(!/\{\s*merge/.test(fn), 'the write must not pass a merge options object at all')
  assert.ok(fn.includes('tombstoneDocument('), 'the document written is the bookkeeping-only one')
  const doc = src.split('export function tombstoneDocument(')[1].split('export async function tombstoneEntry(')[0]
  for (const field of ['owner', 'collection', 'deleted', 'deletedAt', 'updatedAt', 'deviceId']) {
    assert.ok(doc.includes(field), field + ' belongs on a tombstone')
  }
  assert.ok(!doc.includes('...entry'), 'a tombstone must never spread the record back onto itself')
})
