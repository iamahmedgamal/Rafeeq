// How many brands in the product data still have no verdict?
//
// The unit is the brand, not the product row: 1,548 brand tokens sit behind the unknown products, and
// one verdict answers every product under its token. A token the app cannot resolve through
// findBrandReference is a gap — unless it is not a brand at all, which is what brandNonTokens.js
// records (a number, a letter, «Healthy», a barcode). Those are counted apart, never as pending work.
//
//   node scripts/brand-gap.mjs            summary
//   node scripts/brand-gap.mjs --list     the pending tokens, biggest first
//   node scripts/brand-gap.mjs --json     the same, machine-readable
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { EGYPT_PRODUCTS_SEED } = await import(path.join(root, 'src/data/productsSeed.js'))
const { mergeProductSources } = await import(path.join(root, 'src/utils/productMerge.js'))
const { findBrandReference, nonBrandToken } = await import(path.join(root, 'src/utils/brandPresentation.js'))
const { canonicalBrandKey } = await import(path.join(root, 'src/data/brandAliases.js'))

const readJson = (f) => {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'src/data', f), 'utf8')) } catch { return [] }
}
const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [
  ...readJson('productsOffEgypt.json'),
  ...readJson('productsOffEgypt622.json'),
  ...readJson('productsOpenFoodFacts.json'),
])
const byBrand = new Map()
for (const row of merged) {
  const brand = String(row.brand || '').trim()
  if (!brand) continue
  const key = canonicalBrandKey(brand)
  if (!byBrand.has(key)) byBrand.set(key, { brand, records: 0, samples: [] })
  const entry = byBrand.get(key)
  entry.records++
  const name = String(row.name || row.nameEn || '').trim()
  if (name && entry.samples.length < 2 && !entry.samples.includes(name)) entry.samples.push(name)
}
const unresolved = [...byBrand.values()].filter((entry) => !findBrandReference(entry.brand))
const pending = []
const nonBrand = { 'not-a-brand': { tokens: 0, records: 0 }, fragment: { tokens: 0, records: 0 } }
for (const entry of unresolved) {
  const nonToken = nonBrandToken(entry.brand)
  if (nonToken) {
    nonBrand[nonToken.kind].tokens++
    nonBrand[nonToken.kind].records += entry.records
    continue
  }
  pending.push(entry)
}
pending.sort((a, b) => b.records - a.records || a.brand.localeCompare(b.brand))
const summary = {
  products: merged.length,
  brandTokens: byBrand.size,
  pendingBrands: pending.length,
  pendingRecords: pending.reduce((sum, entry) => sum + entry.records, 0),
  nonBrandTokens: nonBrand['not-a-brand'].tokens,
  nonBrandRecords: nonBrand['not-a-brand'].records,
  fragmentTokens: nonBrand.fragment.tokens,
  fragmentRecords: nonBrand.fragment.records,
  singleRecordBrands: pending.filter((entry) => entry.records === 1).length,
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ ...summary, pending }, null, 1))
} else {
  console.log('products merged      :', summary.products)
  console.log('brand tokens         :', summary.brandTokens)
  console.log('pending brands       :', summary.pendingBrands, 'covering', summary.pendingRecords, 'product records')
  console.log('  single-record      :', summary.singleRecordBrands)
  console.log('not brands (counted apart):', summary.nonBrandTokens, 'tokens /', summary.nonBrandRecords, 'records')
  console.log('fragments (counted apart):', summary.fragmentTokens, 'tokens /', summary.fragmentRecords, 'records')
  if (process.argv.includes('--list')) {
    for (const entry of pending) console.log([entry.brand, entry.records, entry.samples.join(' / ')].join('\t'))
  }
}
