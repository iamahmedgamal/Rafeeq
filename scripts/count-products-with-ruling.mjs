#!/usr/bin/env node
// How many products carry a boycott ruling, out of how many.
//
// This number gets quoted to the owner, so it is measured here and nowhere else. A product carries a ruling when the
// brand we can name for it has a row in the boycott reference: the brand comes from the pack-front table when that
// table knows the barcode, and from the product record otherwise. Both paths are counted and printed apart, because a
// brand read off the pack and a brand inherited from an import row are not the same evidence.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRODUCT_BRAND_FROM_SOURCE } from '../src/data/productBrandFromSource.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'
import { BRAND_ALIASES } from '../src/data/brandAliases.js'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const readJson = name => JSON.parse(fs.readFileSync(path.join(root, 'src/data', name), 'utf8'))

const norm = value => String(value || '').toLowerCase().replace(/[\u064B-\u0652]/g, '').replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').trim()

// Every name the reference answers to: its own brand, its aliases, and any alias table entry that points at it.
const ruled = new Set()
for (const row of BOYCOTT_BRAND_REFERENCE) {
  if (!row || !row.brand) continue
  if (norm(row.brand)) ruled.add(norm(row.brand))
  for (const alias of row.aliases || []) if (norm(alias)) ruled.add(norm(alias))
}
for (const [alias, target] of Object.entries(BRAND_ALIASES || {})) {
  const name = typeof target === 'string' ? target : target && (target.brand || target.name)
  if (name && ruled.has(norm(name)) && norm(alias)) ruled.add(norm(alias))
}

// A barcode is the same barcode with or without its leading zeros: the pack table stores 13 digits and the import
// rows pad to 14, so both sides are keyed on the digits with the padding removed.
const code = value => String(value || '').replace(/\D/g, '').replace(/^0+/, '')
const fromPack = new Map()
for (const row of PRODUCT_BRAND_FROM_SOURCE) if (row && row.gtin && row.brand) fromPack.set(code(row.gtin), row.brand)

// The four files overlap: the same pack can sit in the seed and in an import run. One product is counted once, keyed
// by its barcode when it has one and by its name otherwise.
const seen = new Set()
const products = []
for (const product of [
  ...EGYPT_PRODUCTS_SEED,
  ...readJson('productsOffEgypt.json'),
  ...readJson('productsOffEgypt622.json'),
  ...readJson('productsOpenFoodFacts.json')
]) {
  const key = code(product.gtin) || 'n:' + norm(product.nameEn || product.name)
  if (!key || seen.has(key)) continue
  seen.add(key)
  products.push(product)
}

let packRuled = 0
let recordRuled = 0
let unnamed = 0
let ownVerdict = 0
for (const product of products) {
  const packBrand = fromPack.get(code(product.gtin))
  const recordBrand = product.brand || product.brandEn
  const brand = packBrand || recordBrand
  if (!brand) unnamed++
  const byBrand = brand && ruled.has(norm(brand))
  // A product can also carry its own verdict on the record (the seed and the import runs write one when the row was
  // judged directly). That is a ruling too, and it is counted apart so the two kinds stay visible.
  const byRecord = Boolean(product.verdict || product.campaign)
  if (!byBrand && !byRecord) continue
  if (byBrand && packBrand) packRuled++
  else if (byBrand) recordRuled++
  else ownVerdict++
}

const total = products.length
const withRuling = packRuled + recordRuled + ownVerdict
const report = { withRuling, total, fromPack: packRuled, fromRecord: recordRuled, ownVerdict, withoutBrand: unnamed, share: total ? Number((withRuling / total * 100).toFixed(1)) : 0 }
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report))
} else {
  console.log(`${withRuling} من ${total} (${report.share}%)`)
  console.log(`  براند من صورة العبوة: ${packRuled}`)
  console.log(`  براند من سجل المنتج: ${recordRuled}`)
  console.log(`  حكم على السجل نفسه: ${ownVerdict}`)
  console.log(`  من غير براند أصلاً: ${unnamed}`)
}
