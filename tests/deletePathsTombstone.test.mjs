import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { noteDeletedEntry } from '../src/utils/syncDeletion.js'
import { restoreLocalFromAccount } from '../src/utils/userRestore.js'
import { TOMBSTONE_FIELDS } from '../src/utils/userSyncStore.js'
import { documentIdFor, toDocument } from '../src/utils/userSync.js'

// Every delete in the app that removes a row the account also holds has to write a tombstone.
//
// Five paths did not: a fever reading, a whole set of temperature readings for one child, a lab
// result, a reading from the vitals log, and a transaction removed from the budget panel. Each one
// dropped the row out of the local list and stopped there, so the account kept the document, the next
// restore put the row back on the screen, and the medical data or the amount the person believed they
// had deleted stayed readable in Firestore.
//
// syncedDeletesWriteTombstones.test.mjs guards these paths by reading the source. This file proves
// the behaviour instead: it runs the delete the way the screen runs it, then restores from the
// account and shows the row does not come back. The first restore in each test is the control -
// before the delete, the same restore does bring the row down - so a green test is not green because
// the restore did nothing.

const UID = 'uid-ahmed'
const account = { uid: UID, email: 'ahmed@example.test', isAnonymous: false }
const AT = '2026-12-05T11:00:00.000Z'
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const memoryStorage = (seed = {}) => {
  const map = new Map(Object.entries(seed))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)) },
    removeItem: (key) => { map.delete(key) },
    value: (key) => { try { return JSON.parse(map.get(key) || 'null') } catch { return null } },
  }
}

// The account as the sync layer writes it: one document per record, at the id the app derives.
const accountStore = () => {
  const documents = new Map()
  const api = {
    doc: (_db, ...path) => ({ path: path.join('/') }),
    collection: (_db, ...path) => ({ path: path.join('/') }),
    setDoc: async (ref, data) => { documents.set(ref.path, data) },
    getDocs: async (ref) => ({
      docs: [...documents.entries()]
        .filter(([path]) => path.startsWith(ref.path + '/'))
        .map(([path, data]) => ({ id: path.split('/').pop(), data: () => data })),
    }),
  }
  const pathFor = (collection, row) => `users/${UID}/${collection}/${documentIdFor(collection, row)}`
  return {
    api,
    seed(collection, row) { documents.set(pathFor(collection, row), toDocument(collection, row, { uid: UID, deviceId: 'dev-test' })) },
    documentFor(collection, row) { return documents.get(pathFor(collection, row)) },
    entriesFor(collection) {
      return [...documents.entries()]
        .filter(([path]) => path.startsWith(`users/${UID}/${collection}/`))
        // The shape readUserCollection returns: the document id beside the record's own id, with the
        // record's fields winning, so a record that carries an id keeps it.
        .map(([path, data]) => { const id = path.split('/').pop(); return { id, documentId: id, ...data } })
    },
  }
}

async function deleteAndRestore({ collection, row, localKey }) {
  const store = accountStore()
  store.seed(collection, row)

  // Control: with the row still live on the account, a restore puts it on the device.
  const before = memoryStorage()
  restoreLocalFromAccount({ remoteByCollection: { [collection]: store.entriesFor(collection) }, storage: before })
  assert.equal((before.value(localKey) || []).length, 1, 'the control restore must bring the row down, or the test proves nothing')

  // The screen's delete: the row leaves the local list, and a tombstone goes to the account.
  const storage = memoryStorage({ [localKey]: JSON.stringify([row]) })
  storage.setItem(localKey, JSON.stringify([]))
  const deleted = await noteDeletedEntry(collection, row, { user: account, db: {}, storage, api: store.api, now: AT })
  assert.equal(deleted.ok, true, 'the tombstone write must succeed')

  // The document that was the row is bookkeeping only: the record's own fields are gone.
  const after = store.documentFor(collection, row)
  assert.deepEqual(Object.keys(after).sort(), [...TOMBSTONE_FIELDS].sort(), 'only the tombstone fields survive')
  for (const field of Object.keys(row)) {
    if (TOMBSTONE_FIELDS.includes(field)) continue
    assert.equal(after[field], undefined, `${field} must not be left in the account`)
  }

  // And a restore after the delete does not bring it back.
  restoreLocalFromAccount({ remoteByCollection: { [collection]: store.entriesFor(collection) }, storage })
  assert.deepEqual(storage.value(localKey), [], 'a deleted row must not come back on the next restore')
  return { storage, after }
}

test('deleting a fever reading removes its document, and the restore does not bring it back', async () => {
  const row = { id: 'fv_1', memberId: 'm1', temp: 38.6, at: AT, sourceKey: 'rfq_fam_fevers' }
  const { after } = await deleteAndRestore({ collection: 'family', row, localKey: 'rfq_fam_fevers' })
  assert.equal(after.temp, undefined, 'the temperature itself must not stay in the account')
  const family = read('../src/components/Family.jsx')
  assert.ok(family.includes("m.tombstoneNow('family',goneF,'rfq_fam_fevers')"), 'the fever delete must write a tombstone')
  assert.ok(family.includes("m.tombstoneNow('family',goneV,'rfq_fam_vitals')"), 'and so must the reading it came from')
})

test('clearing every temperature reading for one child removes all of that child documents', async () => {
  const store = accountStore()
  const child = { id: 'm1', name: 'سلمى' }
  const readings = [
    { id: 'fv_1', memberId: 'm1', temp: 38.6, at: AT, sourceKey: 'rfq_fam_fevers' },
    { id: 'fv_2', memberId: 'm1', temp: 39.1, at: AT, sourceKey: 'rfq_fam_fevers' },
    { id: 'fv_3', memberId: 'm2', temp: 37.4, at: AT, sourceKey: 'rfq_fam_fevers' },
  ]
  const vitals = [
    { id: 'v_1', type: 'temp', memberId: 'm1', value: 38.6, at: AT, sourceKey: 'rfq_fam_vitals' },
    { id: 'v_2', type: 'temp', memberId: 'm2', value: 37.4, at: AT, sourceKey: 'rfq_fam_vitals' },
  ]
  for (const row of readings) store.seed('family', row)
  for (const row of vitals) store.seed('family', row)

  const storage = memoryStorage({
    rfq_fam_fevers: JSON.stringify(readings),
    rfq_fam_vitals: JSON.stringify(vitals),
  })
  const goneFevers = readings.filter((row) => row.memberId === child.id)
  const goneVitals = vitals.filter((row) => row.memberId === child.id && row.type === 'temp')
  storage.setItem('rfq_fam_fevers', JSON.stringify(readings.filter((row) => row.memberId !== child.id)))
  storage.setItem('rfq_fam_vitals', JSON.stringify(vitals.filter((row) => !(row.memberId === child.id && row.type === 'temp'))))

  for (const row of goneFevers) await noteDeletedEntry('family', row, { user: account, db: {}, storage, api: store.api, now: AT })
  for (const row of goneVitals) await noteDeletedEntry('family', row, { user: account, db: {}, storage, api: store.api, now: AT })

  for (const row of [...goneFevers, ...goneVitals]) {
    const after = store.documentFor('family', row)
    assert.deepEqual(Object.keys(after).sort(), [...TOMBSTONE_FIELDS].sort(), 'every document of that child is a tombstone now')
  }
  restoreLocalFromAccount({ remoteByCollection: { family: store.entriesFor('family') }, storage })
  const feverIds = (storage.value('rfq_fam_fevers') || []).map((row) => row.id)
  const vitalIds = (storage.value('rfq_fam_vitals') || []).map((row) => row.id)
  assert.deepEqual(feverIds, ['fv_3'], 'the child readings stay deleted, the other child keeps theirs')
  assert.deepEqual(vitalIds, ['v_2'], 'and the vitals the same way')
  const family = read('../src/components/Family.jsx')
  assert.ok(family.includes("const goneV=vitals.filter(x=>x.type==='temp'&&x.memberId===active?.id)"), 'the clear handler collects what it is about to delete')
})

test('deleting a lab result removes its document, and the restore does not bring it back', async () => {
  const row = { id: 'lb_1', memberId: 'm1', name: 'HbA1c', val: '6.1', date: '2026-12-01', sourceKey: 'rfq_fam_labs' }
  const { after } = await deleteAndRestore({ collection: 'family', row, localKey: 'rfq_fam_labs' })
  assert.equal(after.val, undefined, 'the lab value must not stay in the account')
  const family = read('../src/components/Family.jsx')
  assert.ok(family.includes("m.tombstoneNow('family',[l],'rfq_fam_labs')"), 'the lab delete must write a tombstone')
})

test('deleting a vitals reading from the vitals log removes its document', async () => {
  const row = { id: 'v_9', type: 'bp', memberId: 'm1', systolic: 118, diastolic: 76, at: AT, sourceKey: 'rfq_fam_vitals' }
  const { after } = await deleteAndRestore({ collection: 'family', row, localKey: 'rfq_fam_vitals' })
  assert.equal(after.systolic, undefined, 'the reading must not stay in the account')
  const log = read('../src/components/VitalsLog.jsx')
  assert.ok(log.includes("m.tombstoneNow('family', [r], 'rfq_fam_vitals')"), 'the vitals log delete must write a tombstone')
})

test('deleting a transaction from the budget panel removes its document from expenses', async () => {
  const row = { id: 'e_7', date: '2026-12-04', amount: 45, category: 'transport', note: 'مترو', sourceKey: 'rfq_expenses_v1' }
  const { after } = await deleteAndRestore({ collection: 'expenses', row, localKey: 'rfq_expenses_v1' })
  assert.equal(after.amount, undefined, 'the amount must not stay in the account')
  const panel = read('../src/components/BudgetPanel.jsx')
  assert.ok(panel.includes("m.tombstoneNow('expenses',[ex])"), 'the budget panel delete must write a tombstone')
})
