// Regenerates the prefix-candidate table from the catalogue in this repo, under the strict rule:
// a 9-digit prefix may stand behind a brand verdict only when EVERY product carrying it is that brand.
// Anything else is printed as an exception with the barcode that broke it, instead of picking a winner
// and staying quiet. Run: node scripts/prefix-candidates.mjs [--write]
import fs from 'node:fs'
import path from 'node:path'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'

const MIN_PRODUCTS = 3
const ROOT = path.resolve(import.meta.dirname, '..')
const family = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data/brand_family.json'), 'utf8'))
// A brand the corpus records as another brand's own line is one name to this rule, while keeping its
// own card and alias key. docs/data/brand_family.json carries the entries and their sources.
const documented = (entry) => !!(entry && entry.parent && entry.source && entry.why && entry.decided)
const familyKey = (key) => (family[key] && family[key].parent ? String(family[key].parent) : key)
const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/productsOpenFoodFacts.json'), 'utf8'))

const byBrand = new Map()
for (const row of BOYCOTT_BRAND_REFERENCE) {
  const key = canonicalBrandKey(row.brand)
  if (key && !byBrand.has(key)) byBrand.set(key, row)
}
const hasVerdict = row => !!row && row.tier && row.tier !== 'unknown' && !/needs-review|unverified/.test(row.tier)

const gtin13 = value => {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 14 && digits.startsWith('0')) return digits.slice(1)
  return digits.length === 13 ? digits : ''
}

const groups = new Map()
for (const product of catalogue) {
  const gtin = gtin13(product.gtin || product.barcode)
  if (!gtin) continue
  const prefix = gtin.slice(0, 9)
  const entry = groups.get(prefix) || { prefix, products: [], brands: new Map(), foldedBy: new Set() }
  const brand = String(product.brand || '').trim()
  const rawKey = canonicalBrandKey(brand)
  const key = familyKey(rawKey)
  if (key !== rawKey && documented(family[rawKey])) entry.foldedBy.add(rawKey)
  entry.products.push({ gtin, brand, key, name: product.name || '', source: product.source || '' })
  if (key) entry.brands.set(key, brand)
  groups.set(prefix, entry)
}

const candidates = []
const exceptions = []
for (const entry of groups.values()) {
  // Three products is the floor. A prefix whose brand family is on record with a source, a reason and
  // a date may publish on two: the confidence then comes from the evidence, not from the count.
  const floor = entry.foldedBy.size ? 2 : MIN_PRODUCTS
  if (entry.products.length < floor) continue
  const keys = [...entry.brands.keys()]
  const reference = keys.length === 1 ? byBrand.get(keys[0]) : null
  if (keys.length !== 1) {
    exceptions.push({ ...entry, reason: 'more than one brand carries this prefix' })
    continue
  }
  if (!reference) {
    exceptions.push({ ...entry, reason: 'the brand is not in the reference' })
    continue
  }
  if (!hasVerdict(reference)) {
    exceptions.push({ ...entry, reason: 'the brand row carries no verdict' })
    continue
  }
  candidates.push({ ...entry, reference, brand: reference.brand || entry.brands.get(keys[0]), floor })
}

const lines = ['prefix9\tproducts\tfloor\tbrands\tparents\tbrand_in_reference\ttier\thas_verdict\tsuggest\tsample_gtins']
for (const item of candidates.sort((a, b) => b.products.length - a.products.length)) {
  lines.push([
    item.prefix,
    item.products.length,
    item.floor,
    item.brands.get(canonicalBrandKey(item.reference.brand)) || item.reference.brand,
    item.reference.company || '',
    item.reference.brand,
    item.reference.tier || '',
    'yes',
    'CANDIDATE',
    item.products.slice(0, 3).map(p => p.gtin).join(' ')
  ].join('\t'))
}
const report = ['# Exceptions: prefixes the strict rule refuses, with the product that broke them', '']
for (const item of exceptions.sort((a, b) => b.products.length - a.products.length)) {
  report.push(`${item.prefix}  products=${item.products.length}  ${item.reason}`)
  for (const product of item.products) report.push(`    ${product.gtin}  ${product.brand || '(no brand)'}  ${product.name}  ${product.source}`)
}
report.push('', `candidates: ${candidates.length}   exceptions: ${exceptions.length}   catalogue products: ${catalogue.length}`)

if (process.argv.includes('--write')) {
  const out = path.join(ROOT, 'data-queue/prefix-candidates.generated.tsv')
  fs.writeFileSync(out, lines.join('\n') + '\n')
  fs.writeFileSync(out.replace('.tsv', '.exceptions.txt'), report.join('\n') + '\n')
  console.log('written', out)
}
console.log(lines.join('\n'))
console.log('\n' + report.join('\n'))
