import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// 21 December 2026: seven rows carried the wrong brand, and a wrong brand is a wrong verdict - «دانجو» is دانون,
// «Beyti bee» is بيتي, «ريتاج» is الريتاج. The catalog agent verified each one against a published page; the fix is
// data, applied before the brand reference is read, so the verdict follows the right brand.
const fixes = JSON.parse(fs.readFileSync(new URL('../src/data/productBrandFixes.json', import.meta.url), 'utf8'))
const products = JSON.parse(fs.readFileSync(new URL('../public/data/products.json', import.meta.url), 'utf8')).items
const byGtin = new Map(products.map(item => [String(item.gtin).replace(/^0+/, ''), item]))

test('every brand fix carries a published source and a basis', () => {
  for (const [gtin, fix] of Object.entries(fixes)) {
    assert.match(String(fix.source || ''), /^https:\/\//, `${gtin} has no published source`)
    assert.ok(String(fix.basis || '').trim().length > 20, `${gtin} has no basis sentence`)
    assert.ok(fix.brand && fix.oldBrand, `${gtin} names both brands`)
  }
})

test('the corrected brand is what the catalogue ships, and the verdict follows it', () => {
  const expectations = {
    '6223002380664': { brand: 'Danone', classification: 'listed', verdict: 'yes' },
    '6223002380671': { brand: 'Danone', classification: 'listed', verdict: 'yes' },
    '6223007523943': { brand: 'Beyti', classification: 'reviewed', verdict: 'no' },
    '6223007523950': { brand: 'Beyti', classification: 'reviewed', verdict: 'no' }
  }
  for (const [gtin, want] of Object.entries(expectations)) {
    const item = byGtin.get(gtin)
    assert.ok(item, gtin + ' is in the catalogue')
    assert.equal(item.brand, want.brand, gtin + ' brand')
    assert.equal(item.classification, want.classification, gtin + ' classification')
    assert.equal(item.verdict, want.verdict, gtin + ' verdict')
    assert.equal(item.brandFixSource, fixes[gtin].source, gtin + ' carries its source')
  }
})

test('a corrected brand with no corpus row is unlisted, never cleared', () => {
  // الريتاج has no corpus row yet, so the catalogue must not present it as a clearance: unlisted is the honest answer
  // until the row exists. This is the rule the owner set - no verdict without a row behind it.
  for (const gtin of ['6224000093648', '6224000093655', '6224000093877']) {
    const item = byGtin.get(gtin)
    assert.equal(item.brand, 'الريتاج', gtin + ' brand')
    assert.equal(item.classification, 'unlisted', gtin + ' stays unlisted while its corpus row is missing')
    assert.equal(item.verdict, undefined, gtin + ' carries no verdict')
  }
})
