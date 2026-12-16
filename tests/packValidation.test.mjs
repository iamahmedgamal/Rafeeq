import test from 'node:test'
import assert from 'node:assert/strict'
import { rowUsable, usableValue, rowPasses, sanitizeRows, packRowsAcceptable, packDocumentAcceptable, TRANSIT_TYPES, PACK_CLASSES_WITH_RULES } from '../src/utils/packValidation.js'

const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }
const C = await import('../src/utils/refCache.js')
const snapOf = rows => ({ empty: !rows.length, docs: rows.map(r => ({ id: r.id, data: () => { const { id, ...rest } = r; return rest } })) })
const reset = () => { mem.clear(); C.__resetRefCacheForTests() }

test('the generic check refuses what would render as a hole and keeps what would render', () => {
  assert.equal(usableValue('خدمة'), true)
  assert.equal(usableValue('   '), false)
  assert.equal(usableValue(''), false)
  assert.equal(usableValue(null), false)
  assert.equal(usableValue(0), true)
  assert.equal(usableValue(false), true)
  assert.equal(usableValue('x'.repeat(601)), false)
  assert.equal(usableValue('<b>x</b>'), false)
  assert.equal(usableValue('javascript:alert(1)'), false)
  assert.equal(usableValue(['a', 'b']), true)
  assert.equal(usableValue(['a', null]), false)
  assert.equal(usableValue({ label: 'رسم', price: '47 ج' }), true)
  assert.equal(usableValue({ label: 'رسم', price: null }), false)
  // Depth is bounded so a deeply nested document cannot be walked forever.
  assert.equal(usableValue({ a: { b: { c: { d: 'x' } } } }), false)
})

test('a row needs an id and every value usable', () => {
  assert.equal(rowUsable({ id: 'a' }), true)
  assert.equal(rowUsable({ id: '' }), false)
  assert.equal(rowUsable({ id: 'a', name: null }), false)
  assert.equal(rowUsable(null), false)
  assert.equal(rowUsable(['a']), false)
})

test('services: a fees field that is not a list is refused, a list is kept', () => {
  assert.equal(rowPasses('services', { id: 'a', name: 'خدمة', fees: [{ label: 'رسم', price: '47 ج' }] }), true)
  assert.equal(rowPasses('services', { id: 'a', name: 'خدمة', fees: 'غير متاح' }), false)
  assert.equal(rowPasses('services', { id: 'a', name: 'خدمة', docs: 'ورقة' }), false)
})

test('transit: an unknown type, a train with no number, and half a coordinate are all refused', () => {
  // The four kinds the app knows, plus the operator names the bus rows carry in the same field. A type outside the
  // list is still refused - that is what the assertion below checks.
  for (const kind of ['hub', 'train', 'metro', 'bus']) assert.ok(TRANSIT_TYPES.includes(kind), kind)
  assert.equal(TRANSIT_TYPES.includes('plane'), false)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'hub', name: 'محطة' }), true)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'train', no: '986' }), true)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'train' }), false)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'plane' }), false)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'metro', lat: 30.1 }), false)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'metro', lat: 0, lng: 0 }), false)
  assert.equal(rowPasses('transitData', { id: 'a', type: 'metro', lat: 30.1, lng: 31.2 }), true)
  // A row with no type at all is a correction to an existing row, which the merge already handles.
  assert.equal(rowPasses('transitData', { id: 'a', note: 'ملاحظة' }), true)
})

test('intercity: a price that is not text cannot be shown as a price', () => {
  assert.equal(rowPasses('intercityData', { id: 'a', from: 'القاهرة', to: 'الإسكندرية', price: '150 ج' }), true)
  assert.equal(rowPasses('intercityData', { id: 'a', price: 150 }), false)
  assert.equal(rowPasses('intercityData', { id: 'a', duration: 3 }), false)
})

test('family guides are cancelled: no pack class rule remains for them', () => {
  assert.equal(PACK_CLASSES_WITH_RULES.includes('familyGuides'), false)
})

test('a mixed set keeps the rows that pass and reports how many it dropped', () => {
  const rows = [{ id: 'a', name: 'خدمة' }, { id: 'b', name: null }, { id: 'c', type: 'plane' }]
  const out = sanitizeRows('transitData', rows)
  assert.deepEqual(out.docs.map(r => r.id), ['a'])
  assert.equal(out.dropped, 2)
})

test('what a pack may be accepted on: an empty set is a publication, an all-bad set is not', () => {
  const accept = packRowsAcceptable('transitData')
  assert.equal(accept({ rows: [] }), true)
  assert.equal(accept({ rows: [{ id: 'a', type: 'hub' }] }), true)
  assert.equal(accept({ rows: [{ id: 'a', type: 'plane' }] }), false)
  assert.equal(accept({ rows: [{ id: 'a' }, { id: 'b', type: 'plane' }] }), true)
  assert.equal(accept({}), false)
  assert.equal(accept(null), false)
})

test('what a published document may be accepted on: damaged is not the same as empty', () => {
  const validate = raw => {
    if (!raw || !Array.isArray(raw.items)) return null
    const items = raw.items.filter(x => x.ok === true)
    return { items, rejected: raw.items.length - items.length }
  }
  const accept = packDocumentAcceptable(validate)
  assert.equal(accept({ document: { items: [{ ok: true }] } }), true)
  assert.equal(accept({ document: { items: [] } }), true)
  assert.equal(accept({ document: { items: [{ ok: false }] } }), false)
  assert.equal(accept({ document: { items: 'x' } }), false)
  assert.equal(accept({}), false)
  assert.equal(accept({ document: null }), false)
})

test('the class rules are applied to a real read, and a refused row is never cached', async () => {
  reset()
  const rows = [{ id: 'a', type: 'hub', name: 'محطة' }, { id: 'b', type: 'plane', name: 'طيران' }]
  const docs = await C.loadRefCollection('transitData', { fetcher: async () => snapOf(rows) })
  assert.deepEqual(docs.map(r => r.id), ['a'])
  const cached = C.readRefCache('transitData', Date.now())
  assert.deepEqual(cached.docs.map(r => r.id), ['a'])
  assert.equal(C.getRefStatus('transitData').failed, true)
})

test('a read where every row fails the class rules keeps the last good copy', async () => {
  reset()
  let t = 1000
  const now = () => t
  await C.loadRefCollection('transitData', { fetcher: async () => snapOf([{ id: 'a', type: 'hub', name: 'محطة' }]), now })
  t += C.REF_TTL_MS.transitData + 1
  const docs = await C.loadRefCollection('transitData', { fetcher: async () => snapOf([{ id: 'a', type: 'plane', name: 'طيران' }]), now })
  assert.deepEqual(docs.map(r => r.id), ['a'])
  assert.equal(docs[0].type, 'hub')
})

test('a read where every row fails and nothing is cached gives the floor back', async () => {
  reset()
  assert.equal(await C.loadRefCollection('transitData', { fetcher: async () => snapOf([{ id: 'a', type: 'plane', name: 'طيران' }]) }), null)
})

test('rows written by an older build still read back, because the read path is unchanged', async () => {
  reset()
  await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a', name: 'خدمة' }]) })
  const cached = C.readRefCache('services', Date.now())
  assert.equal(cached.docs.length, 1)
  assert.equal(cached.docs[0].name, 'خدمة')
})
