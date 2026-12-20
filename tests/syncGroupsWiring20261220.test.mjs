import { describe, it } from 'node:test'
import { expect } from './support/expect.mjs'
import assert from 'node:assert/strict'
import { firestoreSyncBackend, runGroupSync } from '../src/utils/syncGroups.js'

function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed))
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
    dump: () => Object.fromEntries(map),
  }
}

// A Firestore double with the three calls the adapter uses, so the adapter's path and its not-found rule are tested
// without a project: what cannot be tested here is the network, not the logic.
function fakeFirestore({ documents = {}, collections = {} } = {}) {
  const writes = []
  const api = {
    doc: (_db, ...path) => ({ path: path.join('/') }),
    getDocFromServer: async ref => {
      const data = documents[ref.path]
      return { exists: () => Boolean(data), data: () => data }
    },
    getDocs: async ref => {
      const rows = collections[ref.path.split('/').slice(2).join('/')] || []
      return { docs: rows.map(row => ({ id: row.documentId, data: () => row })) }
    },
    collection: (_db, ...path) => ({ path: path.join('/') }),
    setDoc: async (ref, data) => { writes.push({ path: ref.path, data }) },
  }
  return { api, writes, documents }
}

describe('the Firestore adapter', () => {
  it('reads users/{uid}/sync/{docId} and throws not-found, never a silent null', async () => {
    const { api } = fakeFirestore({ documents: { 'users/u1/sync/expenses': { v: 1, updatedAt: 5, payload: '{"keys":{}}' } } })
    const backend = firestoreSyncBackend({ db: {}, uid: 'u1', api })
    expect(await backend.readDoc('expenses')).toEqual({ v: 1, updatedAt: 5, payload: '{"keys":{}}' })
    await assert.rejects(backend.readDoc('goals'), error => error.code === 'not-found')
  })

  it('writes to the phone\'s path', async () => {
    const { api, writes } = fakeFirestore()
    const backend = firestoreSyncBackend({ db: {}, uid: 'u1', api })
    await backend.writeDoc('worship', { v: 1, updatedAt: 7, payload: '{"keys":{}}' })
    expect(writes).toEqual([{ path: 'users/u1/sync/worship', data: { v: 1, updatedAt: 7, payload: '{"keys":{}}' } }])
  })
})

describe('one run of the group lane', () => {
  it('folds the old documents, then uploads the groups and the index', async () => {
    const storage = memoryStorage({ rfq_haptic_level: '2' })
    const { api, writes, documents } = fakeFirestore({
      collections: {
        expenses: [{ documentId: 'expenses_fp_1', sourceKey: 'rfq_expenses_v1', collection: 'expenses', date: '2026-12-01', amount: 50, updatedAt: '2026-12-01T10:00:00Z' }],
        budgets: [],
        khatma: [],
      },
    })
    const result = await runGroupSync({ storage, db: {}, user: { uid: 'u1' }, api, now: 1797000000000 })
    expect(result.ok).toBe(true)
    expect(result.fold.ok).toBe(true)
    expect(result.fold.applied).toEqual(['rfq_expenses_v1'])
    // settings (the haptic level) and expenses (the folded row) are uploaded, then the index.
    const paths = writes.map(item => item.path).sort()
    expect(paths).toEqual(['users/u1/sync/expenses', 'users/u1/sync/meta', 'users/u1/sync/settings'])
    expect(documents).toBeDefined()
  })

  it('never runs for a guest or a signed-out visitor', async () => {
    const { api, writes } = fakeFirestore()
    const storage = memoryStorage({ rfq_haptic_level: '2' })
    expect(await runGroupSync({ storage, db: {}, user: null, api })).toEqual({ ok: false, reason: 'not-signed-in' })
    expect(await runGroupSync({ storage, db: {}, user: { uid: 'u1', isAnonymous: true }, api })).toEqual({ ok: false, reason: 'not-signed-in' })
    expect(writes).toEqual([])
  })
})
