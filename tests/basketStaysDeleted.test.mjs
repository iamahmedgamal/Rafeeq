// The rule this file exists for, in the owner's words: remove an item from «مشاويري», install an
// update, the item is still gone, and nothing is in that list that he did not put there himself.
//
// The upgrade path a phone actually runs when it opens after an update is startUserDataSync() ->
// runUserDataSync(): the account is read, its documents are merged into the local keys, then this
// device's own records go up. So the test runs that, not a hand-written merge, and then reads the
// local key the way the screen reads it.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  LOCAL_SOURCES, documentIdFor, toDocument,
} from '../src/utils/userSync.js'
import { planRestore } from '../src/utils/userRestore.js'
import { runUserDataSync, SYNC_RUN_KEY } from '../src/utils/userDataSyncRunner.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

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

// The account, holding documents in the shape readUserCollection() returns: the document id first,
// then the fields the old build uploaded.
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
      set(ref, data) { pending.push({ path: ref.path, data }) },
      async commit() { commits.push(pending); pending = [] },
    }),
    setDoc: async (ref, data, options) => { commits.push([{ path: ref.path, data, options }]) },
  }
  return { api, commits }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const AT = '2026-12-09T06:00:00.000Z'

// One row of the basket as the app writes it, and the document an older build made of it.
const basketRow = (svc, name) => ({ k: `${svc}.x`, svc, name, v: null, fee: 0, feePicked: false })
const basketDocument = (row) => {
  const entry = { ...row, sourceKey: 'rfq_trips' }
  const id = documentIdFor('expenses', entry)
  return { id, documentId: id, ...toDocument('expenses', entry, { uid: account.uid, deviceId: 'build-416', now: '2026-12-01T10:00:00.000Z' }) }
}

// A stored document as the reader hands it over: the id, then the fields under data().
const stored = (document) => ({ id: document.id, data: document })

test('the basket is not a synced list, so no account copy of it can be merged back', () => {
  assert.equal(LOCAL_SOURCES.some((source) => source.key === 'rfq_trips'), false,
    'rfq_trips must stay out of LOCAL_SOURCES: a list whose delete leaves nothing behind cannot sync')
})

test('an errand he removed from مشاويري is still gone after the update', async () => {
  const removed = [basketRow('id-card', 'بطاقة الرقم القومي'), basketRow('passport', 'جواز سفر')]
  // He emptied the list; the account still holds the two rows an older build uploaded for him.
  const storage = memoryStorage({ rfq_trips: JSON.stringify([]) })
  const { api, commits } = fakeFirestore({
    'users/uid-ahmed/expenses': removed.map(basketDocument).map(stored),
  })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse(AT) })
  assert.equal(result.ok, true)
  assert.deepEqual(storage.value('rfq_trips'), [], 'the list he emptied is still empty after the update')
  assert.equal(storage.value('rfq_expenses_v1'), undefined, 'a basket row never lands in the expense log')
  assert.equal(commits.length, 0, 'and the device writes nothing back up')
  assert.equal(Number(storage.value(SYNC_RUN_KEY)), Date.parse(AT), 'the update path ran, so the test measured it')
})

test('the errand he kept is still there, and the one he removed is not re-added beside it', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const removed = basketRow('passport', 'جواز سفر')
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept]) })
  const { api } = fakeFirestore({ 'users/uid-ahmed/expenses': [kept, removed].map(basketDocument).map(stored) })
  await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse(AT) })
  assert.deepEqual(storage.value('rfq_trips'), [kept])
})

test('a document naming a list this build no longer syncs is skipped, not folded into another list', () => {
  const plan = planRestore({ expenses: [basketDocument(basketRow('id-card', 'بطاقة الرقم القومي'))] }, memoryStorage())
  assert.equal(plan.writes.length, 0, 'nothing is written from a key with no source')
  assert.equal(plan.skippedCount, 1)
})

test('a trip removed from سجل مصاريف مشاويري is not re-added by the update either', async () => {
  const kept = { id: 'tr_1', label: 'مترو الدقي', cost: 8, at: '2026-12-05T07:10:00.000Z' }
  const removed = { id: 'tr_2', label: 'أتوبيس', cost: 6, at: '2026-12-05T17:40:00.000Z' }
  const entry = (row) => ({ ...row, sourceKey: 'rfq_transit_expense_log' })
  const live = (row) => {
    const id = documentIdFor('expenses', entry(row))
    return { id, documentId: id, ...toDocument('expenses', entry(row), { uid: account.uid, deviceId: 'phone' }) }
  }
  // The delete reached the account as a tombstone at the row's own document, which is what the
  // screen now writes; the row itself is no longer on this phone.
  const tombstone = { id: documentIdFor('expenses', entry(removed)), documentId: documentIdFor('expenses', entry(removed)), deleted: true, updatedAt: '2026-12-08T20:00:00.000Z' }
  const storage = memoryStorage({ rfq_transit_expense_log: JSON.stringify([kept]) })
  const { api } = fakeFirestore({ 'users/uid-ahmed/expenses': [live(kept), live(removed), tombstone].map(stored) })
  await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse(AT) })
  assert.deepEqual(storage.value('rfq_transit_expense_log'), [kept])
})

test('the transit log delete writes a tombstone, so the row cannot come back', () => {
  const transit = read('../src/components/Transit.jsx')
  assert.ok(transit.includes("m.tombstoneNow('expenses',[lg],'rfq_transit_expense_log')"),
    'deleting a logged trip must leave a tombstone at its document')
  assert.ok(transit.includes("m.tombstoneNow('expenses',dropped,'rfq_transit_expense_log')"),
    'a row dropped by the log ceiling must not be restored and counted twice')
})
