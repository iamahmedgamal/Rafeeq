import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { noteDeletedEntry } from '../src/utils/syncDeletion.js'
import { planImport } from '../src/utils/userSync.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

const memoryStorage = () => {
  const map = new Map()
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), map }
}

// A Firestore that only knows how to write one document, which is all a tombstone is.
function fakeFirestore() {
  const commits = []
  const api = {
    doc: (db, ...path) => ({ path: path.join('/') }),
    setDoc: async (ref, data, options) => { commits.push({ path: ref.path, data, options }) },
  }
  return { api, commits }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const anonymous = { uid: 'uid-anon', isAnonymous: true }
const expense = { id: 'e1', amount: 45, category: 'مواصلات', note: 'مترو', date: '2026-12-05' }

test('a delete on a signed-in device writes a tombstone where the record was uploaded', async () => {
  const { api, commits } = fakeFirestore()
  const result = await noteDeletedEntry('expenses', expense, {
    user: account, db: {}, storage: memoryStorage(), api, now: '2026-12-08T20:00:00.000Z',
  })
  assert.equal(result.ok, true)
  assert.equal(commits.length, 1)
  assert.equal(commits[0].path, 'users/uid-ahmed/expenses/expenses_e1')
  assert.equal(commits[0].data.deleted, true)
  assert.equal(commits[0].data.deletedAt, '2026-12-08T20:00:00.000Z')
  assert.equal(commits[0].data.deviceId.length > 0, true, 'the write says which device made the delete')
})

test('an anonymous session writes nothing to an account it does not own', async () => {
  const { api, commits } = fakeFirestore()
  const result = await noteDeletedEntry('expenses', expense, { user: anonymous, db: {}, storage: memoryStorage(), api })
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'not-signed-in')
  assert.equal(commits.length, 0)
})

test('a failed tombstone never throws at the delete the user already confirmed', async () => {
  // التعاقد اتغير: الحذف بقى يتطابور بدل ما يضيع
  const api = { doc: () => ({}), setDoc: async () => { throw new Error('offline') } }
  const storage = memoryStorage()
  const result = await noteDeletedEntry('expenses', expense, { user: account, db: {}, storage, api })
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'queued', 'the delete waits for the next sync instead of being dropped')
  assert.equal(JSON.parse(storage.getItem('rfq_pending_deletions')).length, 1, 'and it is written on the device')
})

test('nothing to delete is not a write', async () => {
  const { api, commits } = fakeFirestore()
  assert.equal((await noteDeletedEntry('expenses', null, { user: account, db: {}, storage: memoryStorage(), api })).reason, 'no-entry')
  assert.equal(commits.length, 0)
})

test('the tombstone is what stops the deleted record coming back on a device that still holds it', () => {
  // A device that still has the entry uploads it again unless the document id on the account is
  // recognised, and a tombstone carries no fields to fingerprint, so the id is all there is.
  const stillHeld = [{ ...expense, sourceKey: 'rfq_expenses_v1' }]
  const withTombstone = planImport('expenses', stillHeld, [{ documentId: 'expenses_e1', deleted: true }])
  assert.equal(withTombstone.toWrite.length, 0, 'a deleted entry must not be uploaded again')
  const withoutTombstone = planImport('expenses', stillHeld, [])
  assert.equal(withoutTombstone.toWrite.length, 1, 'without a tombstone the delete is undone by the next sync')
})

test('the expenses screen records the delete on the account', () => {
  const src = read('../src/components/Expenses.jsx')
  assert.ok(src.includes("m.tombstoneNow('expenses',gone)"), 'deleting an expense must leave a tombstone')
  assert.ok(src.indexOf('persist(rows.filter(r=>r.id!==id))') < src.indexOf('tombstoneNow'), 'the local delete comes first; the tombstone never blocks it')
})
