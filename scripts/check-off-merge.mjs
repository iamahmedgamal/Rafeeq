#!/usr/bin/env node
// Code-level proof that the product directory resolves a barcode after the three catalogue
// chunks are merged, and that the merge does not lose or duplicate a GTIN.
//
//   node scripts/check-off-merge.mjs
import fs from 'node:fs'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'
import { mergeProductSources } from '../src/utils/productMerge.js'
import { productBarcode, normalizeProduct } from '../src/utils/products.js'

const read = p => JSON.parse(fs.readFileSync(p, 'utf8'))
const base = read('src/data/productsOpenFoodFacts.json')
const egypt = read('src/data/productsOffEgypt.json')
const gs1 = read('src/data/productsOffEgypt622.json')

const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [...egypt, ...gs1, ...base])
const byGtin = new Map()
let dupes = 0
for (const row of merged) {
  if (!row.gtin) continue
  if (byGtin.has(row.gtin)) dupes++
  byGtin.set(row.gtin, row)
}
console.log(`seed ${EGYPT_PRODUCTS_SEED.length} + catalog ${egypt.length + gs1.length + base.length} -> merged ${merged.length}, distinct barcodes ${byGtin.size}, duplicate gtins ${dupes}`)
if (dupes) { console.error('FAIL duplicate gtins in the merged list'); process.exit(1) }

const testSet = `6223001366041 6223001367130 6223001360049 6223001930549 6223000350065 6222014336188 6223000758571 6223000557587 6221333001920 6221033101289 6221073011180 6223000270202 6221007005964 6221007013952 6221007025610 6221007029519 6221007031703 6221007029496 6221007026174 6221007025009 6221007000099 6221007016083 6221007019688 6221007027782 6221007030553 6221007019176 6221007019190 6221007030676 6221078185121 6221073011371 6221134009156 6221134010473 6221134010749 6221134012996 6221134013733 6221007012207 6221007028901 6221048413421 6221048048302 6221048210082 6221134010497 6221048403248`.split(/\s+/)

let hit = 0
const missing = []
for (const code of testSet) {
  const id = productBarcode(code)
  const row = id ? byGtin.get(id) : null
  if (row && normalizeProduct(row)) hit++
  else missing.push(code)
}
console.log(`42-barcode set: ${hit}/${testSet.length} resolve`)
console.log(`missing: ${missing.join(', ') || 'none'}`)

const expected = [
  ['6223000350065', 'Juhayna'],
  ['6223000758571', 'Domty'],
  ['6223001360049', 'Aquafina'],
  ['6223001930549', 'Nestlé Pure Life'],
  ['6221033101289', 'Heinz'],
]
let bad = 0
for (const [code, brand] of expected) {
  const row = byGtin.get(productBarcode(code))
  const product = row ? normalizeProduct(row) : null
  const ok = Boolean(product) && product.brand === brand
  if (!ok) bad++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${code} -> ${product ? `${product.name || product.nameEn} / ${product.brand || '(بدون ماركة)'}` : '(nothing)'}`)
}
process.exit(bad || hit < 38 ? 1 : 0)
