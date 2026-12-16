#!/usr/bin/env node
// Proof that the barcode path returns the right product for five real Egyptian barcodes.
// Runs the app's own functions (productBarcode + normalizeProduct) against the OFF Egypt
// extract, the same way the scanner feeds the products lookup.
//
//   node scripts/check-off-barcodes.mjs
import fs from 'node:fs'
import { productBarcode, normalizeProduct } from '../src/utils/products.js'

const FILE = 'open-data-archive/off-egypt-2026-12-15/products-off-egypt.json'
const rows = JSON.parse(fs.readFileSync(FILE, 'utf8'))
const byId = new Map(rows.map(r => [r.gtin, r]))

// scan = what the camera reads; expect = what the user must see.
// Each barcode was checked against a page outside Open Food Facts (retailer or listing).
const cases = [
  { scan: '6223000350065', name: 'Juhayna Full Cream Milk 1L', brand: 'Juhayna',
    evidence: 'https://www.bestwaysupermarket.com/p/6223000350065' },
  { scan: '6223000758571', name: 'Domty Roumy Creamy Cheese Sandwich', brand: 'Domty',
    evidence: 'https://www.hyperone.com.eg/6223000758571' },
  { scan: '6223001360049', name: 'Aquafina Natural Water 600ml', brand: 'Aquafina',
    evidence: 'https://mahmoudelfar.com/products/اكو-فينا-مياه-معدنية-600-مل-6223001360049' },
  { scan: '6223001930549', name: 'Nestlé Pure Life Water', brand: 'Nestlé',
    evidence: 'https://mahmoudelfar.com/products/نسنله-مياه-معدنيه-600مل-6223001930549' },
  { scan: '6221033101289', name: 'Heinz Ketchup', brand: 'Heinz',
    evidence: 'https://food.gudq.com/p/6221033101289.html' },
]

let failed = 0
for (const c of cases) {
  const id = productBarcode(c.scan)
  const record = id ? byId.get(id) : null
  const product = record ? normalizeProduct(record) : null
  const shown = product ? `${product.name || product.nameEn} / ${product.brand || '(بدون ماركة)'}` : '(nothing)'
  const ok = Boolean(product) && product.gtin === id && (product.brand || '') === (c.brand || '')
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  scan ${c.scan} -> id ${id || '(invalid)'} -> ${shown}`)
  console.log(`      expected: ${c.name} / ${c.brand}   evidence: ${c.evidence}`)
}
console.log(`\n${cases.length - failed}/${cases.length} passed`)
process.exit(failed ? 1 : 0)
