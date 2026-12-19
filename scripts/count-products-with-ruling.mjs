#!/usr/bin/env node
// How many products carry a boycott ruling, out of how many.
//
// This number gets quoted to the owner, so it is measured here and nowhere else, and it is measured the
// way the app answers the question: the product list the app builds, and the brand resolution the app
// uses. An earlier version of this script kept its own list of ruled brand spellings and compared names
// for exact equality after normalisation. That undercounted by 691 products, because the app resolves a
// brand through findBrandReference, which knows that «Galaxy» is the Galaxy chocolate row, that «Lay’s»
// and «Lay's» are the same apostrophe, that «المراعي» is Almarai, and that «KitKat» is «Kit Kat». The
// count has to follow the app, or it is measuring a different app.
//
// Three kinds are printed apart, because a brand read off a pack and a brand inherited from an import row
// are not the same evidence, and a verdict written on the product row itself is a third thing.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRODUCT_BRAND_FROM_SOURCE } from '../src/data/productBrandFromSource.js'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'
import { mergeProductSources } from '../src/utils/productMerge.js'
import { findBrandReference, brandCardPresentation } from '../src/utils/brandPresentation.js'
import { currentProductClassification, productBrandFallback } from '../src/utils/products.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, 'src/data', name), 'utf8'))

// A barcode is the same barcode with or without its leading zeros.
const code = (value) => String(value || '').replace(/\D/g, '').replace(/^0+/, '')

// The brand the pack-front table names for a barcode, when it knows it.
const fromPack = new Map()
for (const row of PRODUCT_BRAND_FROM_SOURCE) if (row && row.gtin && row.brand) fromPack.set(code(row.gtin), row.brand)

// The product list the app builds: the seed plus the three import runs, merged the way the app merges them.
const products = mergeProductSources(EGYPT_PRODUCTS_SEED, [
  ...readJson('productsOffEgypt.json'),
  ...readJson('productsOffEgypt622.json'),
  ...readJson('productsOpenFoodFacts.json'),
])

const hasVerdict = (reference) => {
  if (!reference) return false
  const tone = brandCardPresentation(reference).tone
  return tone === 'boycott' || tone === 'clear'
}

let packRuled = 0
let recordRuled = 0
let ownVerdict = 0
let unnamed = 0
for (const product of products) {
  const packBrand = fromPack.get(code(product.gtin))
  const recordBrand = (product.brand || product.brandEn || '').trim()
  const brand = packBrand || recordBrand
  if (!brand) unnamed++
  if (hasVerdict(findBrandReference(brand))) {
    if (packBrand) packRuled++
    else recordRuled++
    continue
  }
  // A product can carry its own verdict on the record, written when the row was judged directly. The
  // app treats an older review as «مراجعة قديمة», not as a current ruling, so only a current one counts.
  if (currentProductClassification(product) === 'listed') ownVerdict++
}

const total = products.length
const withRuling = packRuled + recordRuled + ownVerdict
const report = {
  withRuling,
  total,
  fromPack: packRuled,
  fromRecord: recordRuled,
  ownVerdict,
  withoutBrand: unnamed,
  share: total ? Number(((withRuling / total) * 100).toFixed(1)) : 0,
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report))
} else {
  console.log(`${withRuling} من ${total} (${report.share}%)`)
  console.log(`  براند من صورة العبوة: ${packRuled}`)
  console.log(`  براند من سجل المنتج: ${recordRuled}`)
  console.log(`  حكم على السجل نفسه: ${ownVerdict}`)
  console.log(`  من غير براند أصلاً: ${unnamed}`)
}
