// The rule this file exists for, in the owner's words: remove an item from «مشاويري», install an
// update, the item is still gone. And the other half of the same rule, which is why the basket stays
// on the account: an errand added on another phone still arrives.
//
// The upgrade path a phone runs when it opens after an update is runUserDataSync(): the basket's
// one-time cleanup, then the account is read and merged into the local keys, then this device's own
// records go up. These tests run that, not a hand-written merge, and they read the local key the way
// the screen reads it.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LOCAL_SOURCES, documentIdFor, toDocument } from '../src/utils/userSync.js'
import { runUserDataSync, SYNC_RUN_KEY } from '../src/utils/userDataSyncRunner.js'
import { BASKET_ADOPTED_KEY, BASKET_HELD_KEY } from '../src/utils/basketAdoption.js'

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

// The account. remote holds documents in the shape readUserCollection() returns: the document id,
// then the fields under data(). Writes are applied to remote as well as recorded, because the sync
// reads the account again after writing to it and the tests have to see what the server would hold.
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

const account = { uid: 'uid-ahmed', isAnonymous: false }
const AT = '2026-12-09T06:00:00.000Z'
const at = (iso) => Date.parse(iso)

// A row of the basket as the app writes it, and the document the account holds for it.
const basketRow = (svc, name, fee = 0) => ({ k: `${svc}.x`, svc, name, v: null, fee, feePicked: false })
const basketDocument = (row) => {
  const entry = { ...row, sourceKey: 'rfq_trips' }
  const id = documentIdFor('expenses', entry)
  return { id, documentId: id, ...toDocument('expenses', entry, { uid: account.uid, deviceId: 'phone', now: '2026-12-01T10:00:00.000Z' }) }
}
const stored = (document) => ({ id: document.id, data: document })
const basketId = (row) => documentIdFor('expenses', { ...row, sourceKey: 'rfq_trips' })
const tombstone = (row) => ({
  id: basketId(row),
  data: { owner: account.uid, collection: 'expenses', deleted: true, deletedAt: '2026-12-08T20:00:00.000Z', updatedAt: '2026-12-08T20:00:00.000Z', deviceId: 'phone' },
})
const writesAt = (commits, id) => commits.filter((commit) => commit.path.endsWith(`/${id}`))

test('the basket is on the account again, so his errands follow him to another phone', () => {
  const source = LOCAL_SOURCES.find((item) => item.key === 'rfq_trips')
  assert.ok(source, 'rfq_trips must stay in LOCAL_SOURCES: the basket is his, on every phone he signs in on')
  assert.equal(source.collection, 'expenses')
})

test('an errand he removed before this build does not come back on the first sync after it', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const removedEarly = [basketRow('passport', 'جواز سفر'), basketRow('license', 'رخصة قيادة')]
  // The account still holds every row an older build uploaded for him, because the old delete wrote
  // nothing; it also holds an expense, which the cleanup must not touch.
  const expense = { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', sourceKey: 'rfq_expenses_v1' }
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept]), [BASKET_HELD_KEY]: '1', [SYNC_RUN_KEY]: String(at(AT) - 3 * 24 * 60 * 60 * 1000) })
  const { api, commits, remote } = fakeFirestore({
    'users/uid-ahmed/expenses': [
      ...[kept, ...removedEarly].map(basketDocument).map(stored),
      { id: 'expenses_e1', data: { ...expense, owner: account.uid, collection: 'expenses', deleted: false } },
    ],
  })

  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })

  assert.equal(result.ok, true)
  assert.deepEqual(storage.value('rfq_trips'), [kept], 'the two errands he deleted are not on the screen again')
  assert.equal(storage.value(BASKET_ADOPTED_KEY) !== undefined, true, 'the cleanup is marked done')
  for (const row of removedEarly) {
    const written = writesAt(commits, basketId(row))
    assert.equal(written.length, 1, `${row.name} gets exactly one write`)
    assert.equal(written[0].data.deleted, true, `${row.name} is deleted on the account, not merged back`)
  }
  assert.equal(writesAt(commits, basketId(kept)).length, 0, 'the row he kept is left alone')
  assert.equal(writesAt(commits, 'expenses_e1').filter((commit) => commit.data.deleted === true).length, 0,
    'an expense is not the basket and is never deleted by this')
  assert.equal(storage.value('rfq_expenses_v1').length, 1, 'the expense still restores')
  assert.equal(remote['users/uid-ahmed/expenses'].length, 4, 'three basket rows, two of them now tombstones, and the expense')
  assert.equal(storage.value(SYNC_RUN_KEY), at(AT))
})

test('a new phone signed into an old account keeps the basket instead of deleting it', async () => {
  const rows = [basketRow('id-card', 'بطاقة الرقم القومي'), basketRow('passport', 'جواز سفر')]
  // Fresh install: nothing on the phone, no sync has ever run here, and the account holds his errands.
  const storage = memoryStorage()
  const { api, commits } = fakeFirestore({ 'users/uid-ahmed/expenses': rows.map(basketDocument).map(stored) })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.equal(commits.length, 0, 'a device with no basket of its own deletes nothing on the account')
  assert.deepEqual(storage.value('rfq_trips'), rows, 'his errands arrive on the new phone')
  assert.equal(storage.value(BASKET_ADOPTED_KEY), undefined, 'and the cleanup stays available for the sync that runs once this phone holds his errands')
})

test('a device that has synced but never held a basket deletes nothing', async () => {
  const rows = [basketRow('id-card', 'بطاقة الرقم القومي'), basketRow('passport', 'جواز سفر')]
  // A tablet signed into the same account: it has synced for a week, and it has never held a basket
  // row, so its empty list says nothing about what he deleted anywhere.
  const storage = memoryStorage({ rfq_trips: '[]', [SYNC_RUN_KEY]: String(at(AT) - 7 * 24 * 60 * 60 * 1000) })
  const { api, commits, remote } = fakeFirestore({ 'users/uid-ahmed/expenses': rows.map(basketDocument).map(stored) })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.equal(result.basketAdopted.written, 0, 'no cleanup on a device that never held a basket')
  assert.equal(commits.filter((commit) => commit.data.deleted === true).length, 0, 'nothing on the account is deleted')
  assert.equal(remote['users/uid-ahmed/expenses'].every((doc) => doc.data.deleted !== true), true, 'his errands are still on the account')
  assert.deepEqual(storage.value('rfq_trips'), rows, 'and they arrive on this device')
})

test('the cleanup runs once, and an errand added on another phone arrives afterwards', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const addedElsewhere = basketRow('passport', 'جواز سفر')
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept]), [BASKET_ADOPTED_KEY]: '1' })
  const { api, commits } = fakeFirestore({
    'users/uid-ahmed/expenses': [kept, addedElsewhere].map(basketDocument).map(stored),
  })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.equal(result.basketAdopted.firstRun, false, 'the cleanup does not run a second time')
  assert.equal(commits.length, 0, 'and it writes nothing to the account')
  assert.deepEqual(storage.value('rfq_trips'), [kept, addedElsewhere], 'the row from the other phone arrives')
})

test('a row he removes now stays removed, and a row from another phone still arrives', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const removed = basketRow('passport', 'جواز سفر')
  const arrived = basketRow('license', 'رخصة قيادة')
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept]), [BASKET_ADOPTED_KEY]: '1' })
  // What the account holds after the delete on this phone: the kept row live, the removed row a
  // tombstone with no fields left on it, and one errand added on another phone.
  const { api, commits } = fakeFirestore({
    'users/uid-ahmed/expenses': [stored(basketDocument(kept)), tombstone(removed), stored(basketDocument(arrived))],
  })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.deepEqual(storage.value('rfq_trips').map((row) => row.k), [kept.k, arrived.k],
    'the deleted row stays gone and the errand from the other phone lands')
  assert.equal(commits.length, 0, 'and nothing is written back up')
})

test('the phone that still holds a deleted row drops it instead of uploading it again', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const removed = basketRow('passport', 'جواز سفر')
  // This phone was last synced before the delete, so it still holds both rows.
  const storage = memoryStorage({ rfq_trips: JSON.stringify([kept, removed]), [BASKET_ADOPTED_KEY]: '1' })
  const { api, commits } = fakeFirestore({
    'users/uid-ahmed/expenses': [stored(basketDocument(kept)), tombstone(removed)],
  })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.deepEqual(storage.value('rfq_trips'), [kept], 'the deleted row is gone from this phone too')
  assert.equal(commits.length, 0, 'and it is not written back up')
})

test('one errand on two phones is one row, not two rows with the same k', async () => {
  const mine = basketRow('id-card', 'بطاقة الرقم القومي', 0)
  const theirs = basketRow('id-card', 'بطاقة الرقم القومي', 175)
  const other = basketRow('passport', 'جواز سفر')
  const storage = memoryStorage({ rfq_trips: JSON.stringify([mine]), [BASKET_ADOPTED_KEY]: '1' })
  const { api } = fakeFirestore({
    'users/uid-ahmed/expenses': [stored(basketDocument(theirs)), stored(basketDocument(other))],
  })
  await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  const list = storage.value('rfq_trips')
  assert.equal(list.length, 2, 'his row and the other phone\u2019s other errand, with no duplicate of his own')
  assert.equal(list.find((row) => row.k === mine.k).fee, 0, 'the row already on this phone wins')
})

test('the cleanup deletes basket rows only, and every other list still restores', async () => {
  const kept = basketRow('id-card', 'بطاقة الرقم القومي')
  const expense = { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', sourceKey: 'rfq_expenses_v1' }
  const month = { id: 'm1', month: '2026-11', total: 5000, sourceKey: 'rfq_household_budget_history' }
  const trip = { id: 'tr_1', label: 'مترو الدقي', cost: 8, at: '2026-12-05T07:10:00.000Z', sourceKey: 'rfq_transit_expense_log' }
  const docOf = (entry, id) => ({ id, documentId: id, ...toDocument('expenses', entry, { uid: account.uid, deviceId: 'phone' }) })
  const storage = memoryStorage({ rfq_trips: '[]', [BASKET_HELD_KEY]: '1', [SYNC_RUN_KEY]: String(at(AT) - 3 * 24 * 60 * 60 * 1000) })
  const { api, commits } = fakeFirestore({
    'users/uid-ahmed/expenses': [
      stored(basketDocument(kept)),
      stored(docOf(expense, 'expenses_e1')),
      stored(docOf(month, 'expenses_m1')),
      stored(docOf(trip, 'expenses_tr_1')),
    ],
  })
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at(AT) })
  assert.equal(result.ok, true)
  assert.deepEqual(storage.value('rfq_trips'), [], 'the basket row is the only thing the cleanup deletes')
  assert.equal(writesAt(commits, basketId(kept)).length, 1, 'one tombstone, for the basket row')
  assert.equal(storage.value('rfq_expenses_v1').length, 1, 'the expense still restores')
  assert.equal(storage.value('rfq_household_budget_history').length, 1, 'the saved month still restores')
  assert.equal(storage.value('rfq_transit_expense_log').length, 1, 'the logged trip still restores')
  assert.equal(commits.length, 1, 'and the only write to the account is that one tombstone')
})

test('both ways of removing an errand write a tombstone, and so does the trip log delete', () => {
  const app = read('../src/App.jsx')
  assert.ok(app.includes("m.tombstoneNow('expenses',[row],'rfq_trips')"),
    'un-pressing «ضيف لمشاويري» must tombstone the row it removes')
  assert.ok(app.includes("m.tombstoneNow('expenses',[t],'rfq_trips')"),
    '«شيل» in the basket must tombstone the row it removes')
  assert.ok(app.includes('window.addEventListener(RESTORED_EVENT,onRestored)'),
    'the basket screen must hear the restore, so a row from another phone shows without a restart')
  assert.ok(app.includes('if(trips.length)markBasketHeld(localStorage)'),
    'storing a basket that has rows is what makes this device one that may speak for the account')
  const transit = read('../src/components/Transit.jsx')
  assert.ok(transit.includes("m.tombstoneNow('expenses',[lg],'rfq_transit_expense_log')"),
    'deleting a logged trip must leave a tombstone at its document')
  assert.ok(transit.includes("m.tombstoneNow('expenses',dropped,'rfq_transit_expense_log')"),
    'a row dropped by the log ceiling must not be restored and counted twice')
})
