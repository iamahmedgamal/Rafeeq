// A delete has to reach the other phones.
//
// Removing a document used to remove the cloud copy and nothing else: the phone in the other room kept its
// own copy, the merge never removed anything, and the screen had already said the document was gone. A
// tombstone (an id and the moment of the delete, no content) is what carries the delete across.
//
// The rule is the one every other vault write follows: the newest action wins. A copy whose own time is
// strictly later than the tombstone is an edit made after the delete, so it stays and goes back up. A copy
// with no time, an equal time or an older time is deleted.
import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { vaultTransaction, VAULT_DOCUMENTS as DOCS } from '../src/utils/vaultStorage.js'
import { TOMBSTONE_KEEP_DAYS, clearQueue, deleteVaultDoc, flushCloudQueue, mergeCloudIntoVault, planTombstone, pruneOldDeletes, pullCloudDeletes, pushVaultDelete, queuedCount, setCloudEnabled } from '../src/utils/vaultCloud.js'

const A = 'uid-a'
const EARLIER = '2026-12-04T09:00:00.000Z'
const LATER = '2026-12-05T09:00:00.000Z'
const LATEST = '2026-12-06T09:00:00.000Z'
const sealed = (id, ct, updatedAt) => ({ id, createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct }, ...(updatedAt ? { updatedAt } : {}) })

function memoryStorage() {
  const map = new Map()
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), clear: () => map.clear(), dump: () => Object.fromEntries(map) }
}
// One fake that answers both collections, so a merge can see the documents and the tombstones at once.
function fakeCloud({ docs = [], deletes = [] } = {}) {
  const writes = []
  return {
    writes,
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    getDocs: async ref => (ref.path.endsWith('vaultDeletes')
      ? { docs: deletes.map(row => ({ id: row.id, data: () => row })) }
      : { docs: docs.map(row => ({ id: row.id, data: () => row })) }),
    getDoc: async () => ({ exists: () => false, data: () => null }),
    deleteDoc: async ref => { writes.push(['delete', ref.path]) },
    runTransaction: async (db, fn) => fn({
      get: async () => ({ exists: () => false, data: () => null }),
      set: (ref, doc) => { writes.push(['set', ref.path, doc]) },
    }),
  }
}
const rowsIn = scope => vaultTransaction(DOCS, 'readonly', s => s.getAll(), scope)
const putIn = (scope, row) => vaultTransaction(DOCS, 'readwrite', s => s.put(row), scope)
const clearStore = scope => vaultTransaction(DOCS, 'readwrite', s => s.clear(), scope)
const fresh = async () => { globalThis.localStorage = memoryStorage(); setCloudEnabled(A, true); await clearStore(A) }

test('a tombstone needs an id and a real time, and carries nothing else', () => {
  assert.equal(planTombstone('', LATER).ok, false)
  assert.equal(planTombstone('v_1', '').ok, false)
  assert.equal(planTombstone('v_1', 'x'.repeat(41)).ok, false)
  const ok = planTombstone('v_1', LATER)
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.doc, { id: 'v_1', deletedAt: LATER })
})

test('a document deleted on another phone is removed here, and is not added back in the same pass', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'b2xkZXI=', EARLIER))
  const cloud = fakeCloud({ docs: [sealed('v_1', 'b2xkZXI=', EARLIER)], deletes: [{ id: 'v_1', deletedAt: LATER }] })
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: cloud, db: {} })
  assert.equal(result.deleted, 1, 'the local copy was not removed')
  assert.equal(result.added, 0, 'the deleted document was added back')
  assert.deepEqual(await rowsIn(A), [])
})

test('a copy edited after the delete survives it, and goes back up to the account', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'ZWRpdGVk', LATEST))
  const cloud = fakeCloud({ docs: [], deletes: [{ id: 'v_1', deletedAt: LATER }] })
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: cloud, db: {} })
  assert.equal(result.deleted, 0, 'an edit made after the delete was deleted anyway')
  assert.equal(result.restored, 1)
  assert.equal((await rowsIn(A)).length, 1, 'the newer edit is still on the phone')
  const pushed = cloud.writes.find(write => write[0] === 'set' && String(write[1]).includes('vaultDocs'))
  assert.ok(pushed, 'the edit that came after the delete was not put back on the account')
})

test('a copy with no time of its own does not survive a delete', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'bm90aW1l'))
  const cloud = fakeCloud({ docs: [], deletes: [{ id: 'v_1', deletedAt: LATER }] })
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: cloud, db: {} })
  assert.equal(result.deleted, 1, 'a copy that cannot prove it is newer outlived the delete')
})

test('the delete writes the tombstone before it removes the cloud copy', async () => {
  await fresh()
  const cloud = fakeCloud()
  const result = await deleteVaultDoc({ uid: A, id: 'v_1', deletedAt: LATER, scope: A, api: cloud, db: {} })
  assert.equal(result.ok, true)
  const order = cloud.writes.map(write => write[0] + ':' + String(write[1]).split('/').slice(-2).join('/'))
  assert.equal(order.length, 2, `expected a tombstone and a delete, got ${order.join(', ')}`)
  assert.match(order[0], /^set:.*vaultDeletes\/v_1$/, 'the tombstone is not written first')
  assert.match(order[1], /^delete:.*vaultDocs\/v_1$/)
})

test('an offline delete keeps its moment, so the flush cannot move the delete later', async () => {
  await fresh()
  const offline = { ...fakeCloud(), runTransaction: async () => { throw Object.assign(new Error('offline'), { code: 'unavailable' }) } }
  const result = await deleteVaultDoc({ uid: A, id: 'v_1', deletedAt: LATER, scope: A, api: offline, db: {} })
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'queued')
  assert.equal(queuedCount(A), 1, 'the delete was not queued')
  const queued = Object.values(globalThis.localStorage.dump())
    .map(value => { try { return JSON.parse(value) } catch { return null } })
    .find(list => Array.isArray(list) && list[0]?.kind === 'del')
  assert.ok(queued, 'no queued delete was found')
  assert.equal(queued[0].deletedAt, LATER, 'the queued delete lost the moment of the tap')
})

test('a pull of the tombstones reads only what a tombstone is', async () => {
  await fresh()
  const cloud = fakeCloud({ deletes: [{ id: 'v_1', deletedAt: LATER }, { id: '', deletedAt: LATER }, { id: 'v_2' }] })
  const pulled = await pullCloudDeletes({ uid: A, scope: A, api: cloud, db: {} })
  assert.equal(pulled.ok, true)
  assert.deepEqual(pulled.deletes, [{ id: 'v_1', deletedAt: LATER }], 'a row without an id or a time was accepted')
})

test('the push refuses a tombstone with no time instead of writing one with the moment of upload', async () => {
  await fresh()
  const cloud = fakeCloud()
  const result = await pushVaultDelete({ uid: A, id: 'v_1', deletedAt: '', scope: A, api: cloud, db: {} })
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'no-time')
  assert.equal(cloud.writes.length, 0, 'something was written without a time')
})

test('the screen and the rules carry the same rule', () => {
  const screen = readFileSync('src/components/Vault.jsx', 'utf8')
  const rules = readFileSync('firestore.rules', 'utf8')
  assert.match(screen, /deleteVaultDoc\(\{uid:cloudUidFor\(scope\),id,deletedAt:new Date\(\)\.toISOString\(\),scope\}\)/,
    'the delete does not tell the account when it happened')
  assert.match(screen, /r\?\.deleted\)setCloudNotice/, 'a document removed from another phone is not mentioned')
  assert.match(screen, /r\?\.restored\)setCloudNotice/, 'a document that came back is not mentioned')
  assert.match(rules, /match \/vaultDeletes\/\{docId\}/)
  assert.match(rules, /request\.resource\.data\.deletedAt > resource\.data\.deletedAt/,
    'a tombstone could be moved back in time')
  assert.match(rules, /keys\(\)\.hasOnly\(\['id','deletedAt'\]\)/, 'a tombstone could carry something else')
})

// A tombstone is worth nothing once every phone has seen it, and the merge reads the whole collection every
// time it runs: a collection that grows for the life of the account is a read cost that grows with it. The
// sweep runs from the flush, oldest first, and a phone that stays offline longer than the window can put a
// deleted document back. That trade is deliberate.
const NOW = Date.parse('2026-12-09T12:00:00.000Z')
function pruningCloud(rows) {
  const removed = []
  let asked = null
  return {
    removed,
    get asked() { return asked },
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    where: (field, op, value) => ({ where: { field, op, value } }),
    limit: count => ({ limit: count }),
    query: (ref, ...clauses) => ({ ref, clauses }),
    getDocs: async ref => {
      if (!ref.clauses) return { docs: [] }
      const where = ref.clauses.find(clause => clause.where)
      asked = where.where.value
      return { docs: rows.filter(row => row.deletedAt < asked).map(row => ({ id: row.id, data: () => row })) }
    },
    deleteDoc: async ref => { removed.push(ref.path.split('/').pop()) },
    runTransaction: async () => ({ ok: true }),
  }
}

test('only tombstones older than the window are pruned, and the window is 180 days', async () => {
  await fresh()
  assert.equal(TOMBSTONE_KEEP_DAYS, 180)
  const api = pruningCloud([
    { id: 'old', deletedAt: '2026-01-01T00:00:00.000Z' },
    { id: 'older', deletedAt: '2025-06-01T00:00:00.000Z' },
    { id: 'recent', deletedAt: '2026-12-09T00:00:00.000Z' },
  ])
  const sweep = await pruneOldDeletes({ uid: A, scope: A, api, db: {}, now: NOW })
  assert.equal(sweep.ok, true)
  assert.equal(api.asked, '2026-06-12T12:00:00.000Z', 'the cutoff is not 180 days before now')
  assert.deepEqual(api.removed.sort(), ['old', 'older'], 'the sweep did not take exactly the old ones')
  assert.equal(api.removed.includes('recent'), false, 'a recent tombstone was deleted')
})

test('the flush sweeps even when the queue is empty, and never fails because of it', async () => {
  await fresh()
  clearQueue(A)
  const api = pruningCloud([{ id: 'old', deletedAt: '2026-01-01T00:00:00.000Z' }])
  const flushed = await flushCloudQueue({ uid: A, scope: A, api, db: {} })
  assert.equal(flushed.reason, 'empty')
  assert.equal(flushed.pruned, 1, 'the flush did not sweep the old tombstone')
  const broken = { ...pruningCloud([]), getDocs: async () => { throw new Error('network down') } }
  const stillFlushed = await flushCloudQueue({ uid: A, scope: A, api: broken, db: {} })
  assert.equal(stillFlushed.ok, true, 'a failed sweep broke the flush')
  assert.equal(stillFlushed.pruned, 0)
})
