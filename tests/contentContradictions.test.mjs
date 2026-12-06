import test from 'node:test'
import assert from 'node:assert/strict'
import { contentContradictions } from '../src/utils/contentContradictions.js'
import { validateAppContentPublication } from '../src/utils/appContent.js'

const item = (kind, keys, patch) => ({ kind, ...keys, patch, sourceUrl: 'https://example.gov.eg/x', sourceDate: '2026-12-01' })

test('a price written in the sentence that disagrees with the price field is a contradiction', () => {
  const row = item('metroSubscription', { itemId: 'sub-1' }, { price: '60 ج', note: 'الاشتراك 50 ج.م للطلبة' })
  const found = contentContradictions([row])
  assert.equal(found.length, 1)
  assert.equal(found[0].code, 'price-text-disagrees')
})

test('the same price in the sentence and the field is not a contradiction', () => {
  const row = item('metroSubscription', { itemId: 'sub-1' }, { price: '60 ج', note: 'الاشتراك 60 ج.م للطلبة' })
  assert.deepEqual(contentContradictions([row]), [])
})

test('a note that says there is no address while the row carries one is a contradiction', () => {
  const row = item('placeDetails', { itemId: 'office-1' }, { name: 'مكتب', address: 'شارع القصر العيني', note: 'مفيش عنوان مسجل للفرع' })
  const found = contentContradictions([row])
  assert.equal(found.length, 1)
  assert.equal(found[0].code, 'claims-missing-but-present')
  assert.equal(found[0].field, 'address')
})

test('an unknown state that still holds an amount is a contradiction', () => {
  const row = item('visaPractical', { countryId: 'tr', typeId: 'tourist' }, { costs: [{ label: 'الرسم', amount: '400', kind: 'base', state: 'unknown' }] })
  const found = contentContradictions([row])
  assert.equal(found.length, 1)
  assert.equal(found[0].code, 'unknown-state-with-value')
})

test('the publish gate refuses a document that contradicts itself', () => {
  const bad = { schemaVersion: 1, items: [item('metroSubscription', { itemId: 'sub-1' }, { price: '60 ج', note: 'الاشتراك 50 ج.م' })] }
  assert.equal(validateAppContentPublication(bad), null, 'contradicting document does not publish')
  const good = { schemaVersion: 1, items: [item('metroSubscription', { itemId: 'sub-1' }, { price: '60 ج', note: 'الاشتراك 60 ج.م' })] }
  assert.ok(validateAppContentPublication(good), 'consistent document publishes')
})
