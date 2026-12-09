import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planRestore, applyRestore } from '../src/utils/userRestore.js'
import { SYNC_COLLECTIONS, documentIdFor } from '../src/utils/userSync.js'
import { runUserDataSync, SYNC_EVENT } from '../src/utils/userDataSyncRunner.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
    value: (key) => {
      const raw = map.get(key)
      return raw == null ? undefined : JSON.parse(raw)
    },
  }
}

// The documents have exactly the shape readUserCollection() returns: the document id, then fields.
function fakeFirestore(remote = {}) {
  const commits = []
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => ({
      set(ref, data) { commits.push({ path: ref.path, data }) },
      async commit() {},
    }),
    setDoc: async (ref, data) => { commits.push({ path: ref.path, data }) },
  }
  return { api, commits }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const tombstone = (id) => ({ id, documentId: id, deleted: true, deletedAt: '2026-12-08T19:00:00.000Z' })

test('a delete made on another device removes the copy this device still holds', () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([
      { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' },
      { id: 'e2', date: '2026-12-06', amount: 60, category: 'أكل', note: 'غدا' },
    ]),
  })
  const plan = planRestore({ [SYNC_COLLECTIONS.expenses]: [tombstone('expenses_e1')] }, storage)
  assert.equal(plan.removedByCollection.expenses, 1)
  assert.equal(plan.writes.length, 1)
  assert.equal(plan.writes[0].action, 'removed')
  applyRestore(plan, storage)
  const left = storage.value('rfq_expenses_v1')
  assert.deepEqual(left.map((entry) => entry.id), ['e2'], 'the deleted record is gone and the other one stays')
})

test('a record that arrived and a record that was deleted land in one write for the same key', () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([{ id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }]),
  })
  const plan = planRestore({
    [SYNC_COLLECTIONS.expenses]: [
      tombstone('expenses_e1'),
      { id: 'e9', documentId: 'expenses_e9', date: '2026-12-07', amount: 20, category: 'أكل', note: '', sourceKey: 'rfq_expenses_v1' },
    ],
  }, storage)
  assert.equal(plan.writes.length, 1, 'one key, one write')
  applyRestore(plan, storage)
  const left = storage.value('rfq_expenses_v1')
  assert.deepEqual(left.map((entry) => entry.id), ['e9'])
  assert.equal(plan.removedByCollection.expenses, 1)
  assert.equal(plan.restoredByCollection.expenses, 1)
})

test('a khatma day deleted elsewhere stops counting on this device', () => {
  const storage = memoryStorage({
    rfq_khatmah_done: JSON.stringify({ '2026-12-01': true, '2026-12-02': true }),
  })
  const dead = tombstone(documentIdFor(SYNC_COLLECTIONS.khatma, { date: '2026-12-01' }))
  const plan = planRestore({ [SYNC_COLLECTIONS.khatma]: [dead] }, storage)
  applyRestore(plan, storage)
  assert.deepEqual(storage.value('rfq_khatmah_done'), { '2026-12-02': true })
  assert.equal(plan.removedByCollection.khatma, 1)
})

test('a tombstone for a record this device never had changes nothing', () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([{ id: 'e2', date: '2026-12-06', amount: 60, category: 'أكل', note: 'غدا' }]) })
  const plan = planRestore({ [SYNC_COLLECTIONS.expenses]: [tombstone('expenses_e1')] }, storage)
  assert.deepEqual(plan.writes, [])
  assert.equal(plan.removedCount, 0)
})

test('a setting is a value, not a record: a tombstone never blanks the device that holds it', () => {
  const storage = memoryStorage({ rfq_monthly_budget_limit: JSON.stringify(4000) })
  const plan = planRestore({ [SYNC_COLLECTIONS.budgets]: [tombstone('budgets_rfq_monthly_budget_limit')] }, storage)
  assert.deepEqual(plan.writes, [])
  assert.equal(storage.value('rfq_monthly_budget_limit'), 4000)
})

test('the sync reports the delete and tells the screens that hold the record', async () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([
      { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' },
      { id: 'e2', date: '2026-12-06', amount: 60, category: 'أكل', note: 'غدا' },
    ]),
  })
  const { api } = fakeFirestore({ 'users/uid-ahmed/expenses': [{ id: 'expenses_e1', data: { deleted: true, deletedAt: '2026-12-08T19:00:00.000Z' } }] })
  const events = []
  globalThis.window = { dispatchEvent: (event) => { events.push(event); return true }, addEventListener() {}, removeEventListener() {} }
  try {
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(result.removedCount, 1)
    const detail = events.find((event) => event.type === SYNC_EVENT).detail
    assert.equal(detail.removedCount, 1)
    assert.equal(detail.removed.expenses, 1)
    assert.ok(events.some((event) => event.type === 'rfq-expenses-changed'), 'the mounted expenses screen must be told to re-read')
    assert.deepEqual(storage.value('rfq_expenses_v1').map((entry) => entry.id), ['e2'])
  } finally {
    delete globalThis.window
  }
})

test('the screens that can delete a synced record all record the delete on the account', () => {
  // التعاقد اتغير: الحذف بقى يتطابور بدل ما يضيع
  const family = read('../src/components/Family.jsx')
  assert.ok(family.includes("m.tombstoneNow('family',goneMember?[goneMember]:[],'rfq_fam_members')"), 'deleting a member must tombstone the member')
  assert.ok(family.includes("m.tombstoneNow('meds',dropMeds,'rfq_fam_meds')"), 'deleting a member must tombstone their medications')
  assert.ok(family.includes("m.tombstoneNow('family',dropGrowth,'rfq_fam_growth')"), 'deleting a member must tombstone their records')
  assert.ok(family.includes("s.tombstoneNow('meds',[m],'rfq_fam_meds')"), 'deleting one medication must tombstone it')

  const worship = read('../src/components/Worship.jsx')
  assert.ok(worship.includes("m.tombstoneNow('khatma', [{ date: khatmaDay }], 'rfq_khatmah_done')"), 'un-ticking a khatma day must tombstone that day')
  assert.ok(worship.includes('const removed = Boolean(next[khatmaDay])'), 'the un-tick has to be told apart from the tick')

  const deletion = read('../src/utils/syncDeletion.js')
  assert.ok(deletion.includes('for (const batch of tombstoneBatches(list))'), 'a delete larger than one batch writes every record instead of dropping the rest')
})
