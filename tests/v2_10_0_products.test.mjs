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

test('catalogue data stays unconfirmed; derived policy requires an exact verified brand relationship', () => {
  for (const r of rows) {
    for (const criteria of [null, { version: '' }, { version: 'v1' }, { version: '_' }])
      assert.equal(currentProductClassification(r, criteria), findBrandReference(r.brand)?.tier==='rafeeq-verified-family-policy'?'listed':'unknown', r.id)
    const keys = new Set(productBrowseKeys(r))
    for (const other of ['reviewed', 'listed'])
      assert.ok(!keys.has(productBrowseKey({ classification: `_:${other}` })), r.id + ' ' + other)
    assert.ok(keys.has(productBrowseKey({ classification: '_:unknown' })), r.id)
    assert.equal(r.alternatives.length, 0)
  }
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
