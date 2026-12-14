import test from 'node:test'
import assert from 'node:assert/strict'

const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }
const C = await import('../src/utils/refCache.js')
const snapOf = rows => ({ empty: !rows.length, docs: rows.map(r => ({ id: r.id, data: () => { const { id, ...rest } = r; return rest } })) })
const reset = () => { mem.clear(); C.__resetRefCacheForTests() }

test('a service row that sets name to null is refused, so the built-in row survives', async () => {
  reset()
  // mergeServiceCatalog spreads this over the built-in row of the same id: name null would blank the screen.
  const docs = await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: null }]) })
  assert.equal(docs, null)
})

test('a blank name and a name carrying markup are both refused', async () => {
  reset()
  assert.equal(await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: '   ' }]) }), null)
  reset()
  assert.equal(await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: '<b>x</b>' }]) }), null)
})

test('a null price inside fees is refused', async () => {
  reset()
  const row = { id: 'a', name: 'خدمة', fees: [{ label: 'رسم', price: null }] }
  assert.equal(await C.loadRefCollection('services', { fetcher: async () => snapOf([row]) }), null)
})

test('good rows survive and bad rows are dropped, not the whole set', async () => {
  reset()
  const docs = await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: 'خدمة' }, { id: 'b', name: null }]) })
  assert.equal(docs.length, 1)
  assert.equal(docs[0].id, 'a')
})

test('a dropped row is never cached', async () => {
  reset()
  await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: 'خدمة' }, { id: 'b', name: null }]) })
  const cached = C.readRefCache('services', Date.now())
  assert.equal(cached.docs.length, 1)
  assert.equal(cached.docs[0].id, 'a')
})

test('a later read that is entirely bad keeps the last good copy', async () => {
  reset()
  let t = 1000
  const now = () => t
  const ok = await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: 'خدمة' }]), now })
  assert.equal(ok.length, 1)
  t += C.REF_TTL_MS.services + 1
  const docs = await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: null }]), now })
  assert.equal(docs.length, 1)
  assert.equal(docs[0].name, 'خدمة')
})

test('the check applies to the other two collections too', async () => {
  for (const name of ['transitData', 'intercityData']) {
    reset()
    assert.equal(await C.loadRefCollection(name, { fetcher: async () => snapOf([{ id: 'a', name: null }]) }), null)
  }
  // «بيتك» is cancelled: familyGuides is not a reference collection any more.
  let reads = 0
  assert.equal(await C.loadRefCollection('familyGuides', { fetcher: async () => { reads++; return snapOf([{ id: 'a', name: 'دليل' }]) } }), null)
  assert.equal(reads, 0)
})
