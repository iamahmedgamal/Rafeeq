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
  const key = value => String(value || '').padStart(14, '0')
  const have = new Set(merged.map(r => key(r.gtin)).filter(Boolean))
  const missing = []
  for (const row of [...EGYPT_PRODUCTS_SEED, ...CATALOG]) {
    const g = key(row.gtin)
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


test('a 13-digit seed GTIN and its 14-digit zero-padded catalog form merge', () => {
  const seed = [{ id: 'seed-13', gtin: '6221031490675', name: 'Lay’s Chilli & Lemon' }]
  const catalog = [{ id: 'off-14', gtin: '06221031490675', nameEn: 'Lay’s Chilli & Lemon' }]
  const out = mergeProductSources(seed, catalog)
  assert.equal(out.length, 1)
  assert.equal(out[0].gtin, '06221031490675')
  assert.equal(out[0].name, 'Lay’s Chilli & Lemon')
  assert.equal(out[0].nameEn, 'Lay’s Chilli & Lemon')
})

test('the merged catalog has no duplicate normalized GTINs', () => {
  const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, CATALOG)
  const gtins = merged.filter(row => row.gtin).map(row => String(row.gtin).padStart(14, '0'))
  assert.deepEqual([...new Set(gtins)].sort(), gtins.slice().sort())
})
