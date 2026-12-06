// Identity is the barcode. An id collision between the seed and the catalogue once dropped 93
// shopper-visible barcodes from the directory; this pins the rule that replaced it.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mergeProductSources } from '../src/utils/productMerge.js'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'

const CATALOG = JSON.parse(fs.readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url), 'utf8'))

test('every barcode in either source is in the merged directory', () => {
  const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, CATALOG)
  const have = new Set(merged.map(r => String(r.gtin || '')).filter(Boolean))
  const missing = []
  for (const row of [...EGYPT_PRODUCTS_SEED, ...CATALOG]) {
    const g = String(row.gtin || '')
    if (g && !have.has(g)) missing.push(g)
  }
  assert.deepEqual(missing, [], 'barcodes dropped: ' + missing.slice(0, 5).join(', '))
})

test('a shared barcode is one product, and the seed keeps what it already carries', () => {
  const seed = [{ id: 'same', gtin: '111', name: 'اسم عربي', brand: 'ماركة', note: '' }]
  const catalog = [{ id: 'same', gtin: '111', name: 'English name', brand: 'Brand', note: 'من الكتالوج' }]
  const out = mergeProductSources(seed, catalog)
  assert.equal(out.length, 1)
  assert.equal(out[0].name, 'اسم عربي')
  assert.equal(out[0].brand, 'ماركة')
  assert.equal(out[0].note, 'من الكتالوج', 'an empty field is filled from the catalogue')
})

test('a different barcode stays a separate product even when the ids collide', () => {
  const seed = [{ id: 'x1', gtin: '111', name: 'أ' }]
  const catalog = [{ id: 'x1', gtin: '222', name: 'ب' }]
  const out = mergeProductSources(seed, catalog)
  assert.equal(out.length, 2)
  assert.notEqual(out[0].id, out[1].id)
})
