// The sheet printed «معندناش حكم عليه» for a product whose maker is ruled in the brand reference: the
// app held a current, sourced answer and said nothing about it. Measured on the live head bb43b6b8 -
// barcode 6223000758564 (Domty sandwich cheese) showed «معندناش حكم عليه» with the product's own older
// review date, and no word about Domty's record checked on 05/12/2026.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { currentProductClassification, nameLineExtras, productBrandFallback } from '../src/utils/products.js'
import { findBrandReference } from '../src/utils/brandPresentation.js'
import { PRODUCT_BRAND_FROM_SOURCE as productBrandFromSource } from '../src/data/productBrandFromSource.js'
import { brandCardPresentation } from '../src/utils/brandPresentation.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('a product with no verdict of its own falls back to the maker record', () => {
  const row = { gtin: '6223000758564', name: 'دومتي سندوتش جبنة كريمي سادة', brand: 'Domty', classification: 'unknown' }
  assert.equal(currentProductClassification(row), 'unknown')
  const brand = productBrandFallback(row)
  assert.ok(brand, 'expected the Domty brand row')
  assert.equal(brand.brand, 'Domty')
  assert.match(brand.source, /domty\.org/)
  assert.match(brand.checkedAt, /^\d{4}-\d{2}-\d{2}$/)
  const card = brandCardPresentation(brand)
  assert.notEqual(card.tone, 'unknown')
  assert.equal(card.needsReview, undefined)
})

test('an older review is not a current verdict, so the maker record still shows', () => {
  // The real seed row for 6223000758564 carries the corpus verdict "no" from an older review, which the
  // app labels «مراجعة قديمة (مش حكم)». The sheet must not turn that into silence about the maker.
  const row = { gtin: '6223000758564', name: 'x', brand: 'Domty', classification: 'reviewed', verdict: 'no' }
  assert.equal(currentProductClassification(row), 'reviewed')
  assert.equal(productBrandFallback(row)?.brand, 'Domty')
})

test('a boycotted product keeps its own verdict - the brand never overrides the row', () => {
  const listed = { gtin: '1', name: 'x', brand: 'Domty', classification: 'listed' }
  assert.equal(currentProductClassification(listed), 'listed')
  assert.equal(productBrandFallback(listed), null)
  const byVerdict = { gtin: '1b', name: 'x', brand: 'Domty', classification: 'unknown', verdict: 'yes' }
  assert.equal(productBrandFallback(byVerdict), null)
})

test('a maker nobody ruled on gets no fallback and no clearance', () => {
  const row = { gtin: '2', name: 'y', brand: 'Brand Nobody Reviewed', classification: 'unknown' }
  assert.equal(productBrandFallback(row), null)
  const missing = { gtin: '3', name: 'z', classification: 'unknown' }
  assert.equal(productBrandFallback(missing), null)
})

test('the sheet prints the maker verdict, says whose verdict it is, and carries source and date', () => {
  const sheet = read('src/components/ProductSheet.jsx')
  assert.match(sheet, /const brandRow = productBrandFallback\(row, criteria\)/)
  assert.match(sheet, /الحكم ده على العلامة، مش على المنتج ده\./)
  assert.match(sheet, /brandRow\.brand/)
  assert.match(sheet, /brandSource/)
  assert.match(sheet, /brandReviewedAt/)
})

test('one card carries one verdict and one source: the old lines come off with the fallback', () => {  const sheet = read('src/components/ProductSheet.jsx')
  // The chip may not say «no verdict» while the card prints a verdict below it.
  assert.match(sheet, /brandRuled \? tr\('الحكم على العلامة', 'Brand verdict'\)/)
  // And the product's own source plus its older review date do not sit under the maker's source.
  assert.match(sheet, /\{!brandRuled && <div className="mt-3 flex flex-wrap items-center gap-x-4/)
})

test('the second name line prints only what it adds, and nothing when it adds nothing', () => {
  // The real record for 6223000758564 repeats the Arabic name inside its English field, so the card
  // printed the same sentence twice at the top. The new part is the Latin brand.
  assert.equal(
    nameLineExtras('دومتي دومتي سندوتش جبنة كريمي سادة', 'Domty دومتي سندوتش جبنة كريمي سادة'),
    'Domty',
  )
  assert.equal(nameLineExtras('بيبسي كولا', 'Pepsi Cola'), 'Pepsi Cola')
  assert.equal(nameLineExtras('شيبسي', 'شيبسي'), '')
  assert.equal(nameLineExtras('شيبسي', ''), '')
  // A name that legitimately repeats a word is the record's own, and the first line is never rewritten.
  assert.equal(nameLineExtras('Taw Taw', 'Taw Taw'), '')
  const sheet = read('src/components/ProductSheet.jsx')
  assert.match(sheet, /const secondaryName = nameLineExtras\(displayName,/)
})

test('a row with no brand takes the brand a company source names for that barcode', () => {
  for (const row of productBrandFromSource) {
    const product = { gtin: row.gtin, name: 'x', brand: '', classification: 'unknown' }
    assert.equal(productBrandFallback(product)?.brand, row.brand, row.gtin)
  }
  // The one product no source could place keeps saying it has no record.
  assert.equal(productBrandFallback({ gtin: '6223000756645', name: 'Fromage', brand: '', classification: 'unknown' }), null)
})

test('no invented rows: every sourced brand exists in the reference, with a source and a read date', () => {
  assert.ok(productBrandFromSource.length > 0)
  for (const row of productBrandFromSource) {
    // A GTIN here is the barcode the app resolves after stripping leading zeros: 13 digits for an
    // EAN-13, and 8 for an EAN-8 pack (productBarcode accepts 8, 12, 13 and 14). BigBabol is an EAN-8.
    assert.match(row.gtin, /^(\d{8}|\d{12,14})$/)
    assert.match(row.source, /^https:\/\//)
    assert.match(row.readDate, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(findBrandReference(row.brand), 'brand not in the reference: ' + row.brand)
  }
})
