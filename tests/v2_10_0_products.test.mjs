import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { normalizeProduct } from '../src/utils/products.js'
import { findBrandReference } from '../src/utils/brandPresentation.js'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'

const rows = JSON.parse(fs.readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url), 'utf8'))

test('Open Food Facts catalogue rows are valid, sourced, dated and carry no boycott judgement', () => {
  assert.ok(rows.length > 100)
  const ids = new Set()
  for (const r of rows) {
    assert.ok(normalizeProduct(r), r.id)
    // `classification` stays unknown even on a ruled row: normalizeProduct() drops a row whose classification is
    // not unknown unless it also carries a campaign, a reason and an https campaign source. The ruling travels in
    // `verdict` and currentProductClassification() reads it from there.
    assert.equal(r.classification, 'unknown')
    assert.equal(r.campaign, '')
    assert.equal(r.campaignSource, '')
    assert.equal(r.listed, false)
    assert.match(r.source, /^https:\/\/world\.(openfoodfacts|openbeautyfacts|openproductsfacts)\.org\/product\/\d+$/)
    assert.ok(['2026-11-21','2026-11-22','2026-11-26','2026-12-01'].includes(r.verifiedAt))
    assert.ok(!ids.has(r.id)); ids.add(r.id)
  }
})

test('catalogue rows do not duplicate or override the existing seed rows', () => {
  const seed = new Set(EGYPT_PRODUCTS_SEED.map(r => r.gtin).filter(Boolean))
  // A seed row wins over a catalogue row with the same code: the directory skips catalogue rows whose id or gtin the seed already has.
  const seedKeys = new Set(EGYPT_PRODUCTS_SEED.flatMap(r => [r.id, r.gtin]).filter(Boolean))
  assert.ok(rows.every(r => !seed.has(r.gtin) || seedKeys.has(r.id)))
})

import { currentProductClassification, productBrowseKeys, productBrowseKey } from '../src/utils/products.js'

// 20 Dec 2026: the catalogue is no longer unruled by definition. The boycott batch
// (docs/data/products-final-2026-12-20) gave 1,795 rows a verdict with its basis, and a row that carries one shows
// it - src/utils/products.js currentProductClassification() reads `verdict` before it reads anything else. The
// question this test asks is now: the row shows the verdict it carries, a row without one stays unknown, and no
// row claims a verdict without saying what it rests on.
test('a catalogue row shows the verdict it carries, and a row without one stays unconfirmed', () => {
  let ruled = 0
  for (const r of rows) {
    const corpus = String(r.verdict || '').trim().toLowerCase()
    // The brand reference outranks a row's own verdict: currentProductClassification() asks the reference first, so a
    // row the batch cleared under a brand the reference lists stays listed. The row keeps its verdict; the card says
    // what the reference says.
    const expected = findBrandReference(r.brand)?.tier === 'rafeeq-verified-family-policy' ? 'listed'
      : corpus === 'yes' ? 'listed'
      : corpus === 'no' ? 'reviewed'
      : 'unknown'
    for (const criteria of [null, { version: '' }, { version: 'v1' }, { version: '_' }])
      assert.equal(currentProductClassification(r, criteria), expected, r.id)
    // The facet keys are built from the raw `classification`, which stays unknown on a ruled row.
    const keys = new Set(productBrowseKeys(r))
    assert.ok(keys.has(productBrowseKey({ classification: '_:unknown' })), r.id + ' unknown facet')
    if (corpus) {
      ruled++
      assert.ok(String(r.verdictBasis || '').trim(), r.id + ' carries a verdict and no basis')
    }
    assert.equal(r.alternatives.length, 0)
  }
  assert.ok(ruled > 0, 'the batch ruled on catalogue rows and none of them show a verdict')
})

test('share-alike compliance files ship with the data and match the bundled copy', () => {
  const pub = fs.readFileSync(new URL('../open-data-archive/egypt-products-open-food-facts.json', import.meta.url), 'utf8')
  const src = fs.readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url), 'utf8')
  assert.equal(pub, src)
  const notice = fs.readFileSync(new URL('../public/open-data/OPEN_FOOD_FACTS_NOTICE.md', import.meta.url), 'utf8')
  assert.ok(notice.includes('odbl/1-0') && notice.includes('share-alike') && notice.includes('Open Food Facts'))
  const ui = fs.readFileSync(new URL('../src/components/ProductsDirectory.jsx', import.meta.url), 'utf8')
  assert.ok(ui.includes('opendatacommons.org/licenses/odbl/1-0') && ui.includes('/open-data/OPEN_FOOD_FACTS_NOTICE.md'))
})
