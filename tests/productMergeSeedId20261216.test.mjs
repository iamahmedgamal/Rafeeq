import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeProductSources } from '../src/utils/productMerge.js'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'

test('every merged product row carries a unique id', () => {
  const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [])
  const ids = merged.map(row => row.id)
  assert.ok(ids.every(Boolean), 'no undefined row id')
  assert.equal(new Set(ids).size, ids.length, 'no duplicate row id')
})

test('seed rows without an id keep their gtin identity', () => {
  const merged = mergeProductSources([{ name: 'x', gtin: '06223006315358' }], [])
  assert.equal(merged[0].id, 'seed:06223006315358')
  assert.equal(merged[0].gtin, '06223006315358')
})
