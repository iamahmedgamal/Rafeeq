import test from 'node:test'
import assert from 'node:assert/strict'
import { UI_TEXT } from '../src/utils/uiText.js'
import { readFileSync } from 'node:fs'
import { brandForBarcode } from '../src/utils/brandPrefix.js'
import { brandPrefixConflicts, brandOverlayRow, normalizeBrandOverlay, cleanPrefixes } from '../src/utils/brandOverlay.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'

const row = (brand, tier, prefixes, company = brand + ' Co') => ({ brand, company, tier, prefixes, source: 'https://example.com/x', checkedAt: '2026-12-02', note: 'x'.repeat(40) })
const find = rows => name => rows.find(r => r.brand === name)
const A = row('Alpha', 'not-boycotted-verified', ['622000111'])
const B = row('Beta', 'albadeel-boycott-list', ['622000222'])

test('matching prefix returns the single brand row', () => {
  const rows = [A, B]
  assert.equal(brandForBarcode('6220001119999', rows, find(rows)).brand, 'Alpha')
  assert.equal(brandForBarcode('6220002229999', rows, find(rows)).brand, 'Beta')
})
test('no match, short or bad codes stay unknown', () => {
  const rows = [A]
  assert.equal(brandForBarcode('6220003339999', rows, find(rows)), null)
  assert.equal(brandForBarcode('62200011', rows, find(rows)), null)
  assert.equal(brandForBarcode('', rows, find(rows)), null)
  assert.equal(brandForBarcode('abcdefghijklm', rows, find(rows)), null)
})
test('two brands matching the same code stay unknown', () => {
  const rows = [A, row('Gamma', 'albadeel-boycott-list', ['6220001'.padEnd(9, '1')])]
  assert.equal(brandForBarcode('6220001119999', rows, find(rows)), null)
  assert.ok(brandPrefixConflicts(rows).length > 0)
})
test('a tier without a verdict never answers', () => {
  const rows = [row('Delta', 'brand-identity', ['622000444'])]
  assert.equal(brandForBarcode('6220004449999', rows, find(rows)), null)
  assert.ok(brandPrefixConflicts(rows).some(p => /without a verdict/.test(p)))
})
test('prefix shorter than 9 digits or longer than 12 is rejected', () => {
  assert.equal(cleanPrefixes(['62200011']), null)
  assert.equal(cleanPrefixes(['6220001119999']), null)
  assert.deepEqual(cleanPrefixes(['622000111', '622000111']), ['622000111'])
  assert.equal(brandOverlayRow(row('Eps', 'not-boycotted-verified', ['6220'])), null)
  // A valid prefix with no basis is not carried: every prefix is inferred from the product catalogue, so the
  // row has to say what it was inferred from and how many products carry it.
  assert.equal(brandOverlayRow(row('Eps', 'not-boycotted-verified', ['622000555'])).prefixes, undefined)
  const withBasis = extra => ({ ...row('Eps', 'not-boycotted-verified', ['622000555']), ...extra })
  assert.ok(brandOverlayRow(withBasis({ prefixBasis: { source: 'data-queue/2.10.51/prefix-candidates.tsv', counts: { '622000555': 3 } } })))
  // An unsupported prefix drops the inference only: the row and its verdict still show, because the brand's
  // judgement does not rest on the number.
  const dropped = [
    { source: 'data-queue/2.10.51/prefix-candidates.tsv', counts: { '622000555': 2 } }, // two products is a coin flip
    { source: 'x', counts: { '622000999': 5 } }, // counts belong to another prefix
    { counts: { '622000555': 5 } }, // no source
    undefined // no basis at all
  ]
  for (const prefixBasis of dropped) {
    const kept = brandOverlayRow(withBasis({ prefixBasis }))
    assert.ok(kept, 'the row disappeared instead of losing its prefix')
    assert.equal(kept.prefixes, undefined)
    assert.equal(kept.prefixBasis, undefined)
    assert.equal(kept.tier, 'not-boycotted-verified')
  }
})

// Every prefix the app ships carries the basis it was inferred from, and that basis is at least three products.
// The pinned counts are the guard: a thin number cannot come back with the next catalogue addition.
const SHIPPED = { '622201430': 16, '622300035': 3, '622201431': 3, '622300631': 6, '622300169': 2, '622301657': 4, '622103300': 4, '622103317': 3 }
test('every shipped prefix names its basis, and the basis is three products or more, or two on a recorded brand family', () => {
  const family = brandFamily()
  const familiesOnRecord = new Set(Object.entries(family)
    .filter(([key, entry]) => !key.startsWith('_') && entry.parent && entry.source && entry.why && entry.decided)
    .map(([, entry]) => String(entry.parent)))
  const shipped = {}
  for (const row of BOYCOTT_BRAND_REFERENCE) {
    if (!row.prefixes || !row.prefixes.length) continue
    assert.ok(row.prefixBasis && row.prefixBasis.source, row.brand + ': a prefix ships with no basis')
    assert.ok(row.prefixBasis.source.includes('prefix-candidates'), row.brand + ': the basis does not name the catalogue file')
    for (const prefix of row.prefixes) {
      assert.ok(Number.isInteger(row.prefixBasis.counts[prefix]), row.brand + ' ' + prefix + ': no product count')
      const count = row.prefixBasis.counts[prefix]
      if (count < 3) {
        // Two products are allowed only where the brand's family is on record with evidence: the
        // confidence comes from the source, not from the count.
        assert.equal(count, 2, row.brand + ' ' + prefix + ': fewer than two products behind it')
        assert.ok(familiesOnRecord.has(canonicalBrandKey(row.brand)), row.brand + ' ' + prefix + ': two products and no recorded brand family')
      }
      shipped[prefix] = row.prefixBasis.counts[prefix]
    }
  }
  assert.deepEqual(shipped, SHIPPED, 'the shipped prefix set changed without a basis check')
})
test('a company whose rows disagree fails the conflict check', () => {
  const rows = [row('P1', 'not-boycotted-verified', ['622000666'], 'Parent'), row('P2', 'albadeel-boycott-list', [], 'Parent')]
  assert.ok(brandPrefixConflicts(rows).some(p => /different verdict kinds/.test(p)))
})
test('bundled reference and overlay with conflicts are checked', () => {
  assert.deepEqual(brandPrefixConflicts(BOYCOTT_BRAND_REFERENCE), [])
  const based = (brand, tier, prefixes) => ({ ...row(brand, tier, prefixes), prefixBasis: { source: 'data-queue/2.10.51/prefix-candidates.tsv', counts: Object.fromEntries(prefixes.map(p => [p, 3])) } })
  assert.equal(normalizeBrandOverlay({ schemaVersion: 1, rows: [based('Fine', 'albadeel-boycott-list', ['622000777']), based('Zed', 'albadeel-boycott-list', ['622000777'])] }), null)
  // Without a basis neither row carries the prefix, so the overlay loads and both verdicts stand: two brands
  // disagreeing about a number is a reason to drop the number, not to lose the rows.
  const bare = normalizeBrandOverlay({ schemaVersion: 1, rows: [row('Fine', 'albadeel-boycott-list', ['622000777']), row('Zed', 'albadeel-boycott-list', ['622000777'])] })
  assert.ok(bare)
  assert.equal(bare.rows.length, 2)
  assert.ok(bare.rows.every(r => r.prefixes === undefined))
})
test('screen shows one message for an unknown barcode', () => {
  const s = readFileSync(new URL('../src/components/ProductsDirectory.jsx', import.meta.url), 'utf8')
  assert.ok(!s.includes("الباركود ده مش عندنا. ابلّغ عنه"))
  assert.ok(!s.includes("مش في بياناتنا"))
  // The empty-state sentence is a نصوص key now; assert the key renders and the text it ships.
  assert.match(s, /tx\('products-not-added'\)/)
  assert.equal(UI_TEXT['products-not-added'], 'المنتج نفسه ملوش سجل عندنا، والحكم فوق على العلامة.')
  assert.match(s, /brandForBarcode\(exact, brandRows\)/)
})

// The strict rule: a prefix stands behind a verdict only when every product carrying it is that brand.
// An exception that nobody wrote down fails here, so a new product cannot quietly widen a prefix.
const brandFamily = () => JSON.parse(readFileSync(new URL('../docs/data/brand_family.json', import.meta.url), 'utf8'))
// The rule reads a brand the corpus records as another brand's own line as one name with its parent,
// so this check has to fold the same way or it would flag a prefix the rule accepts.
const folded = (family, key) => (family[key] && family[key].parent ? String(family[key].parent) : key)

test('a brand the corpus records as another brand\'s own line folds to its parent for the prefix rule', () => {
  const family = brandFamily()
  assert.equal(folded(family, 'benson'), 'abuauf')
  const benson = BOYCOTT_BRAND_REFERENCE.find(r => r.brand === 'Benson')
  assert.ok(benson, 'the reference no longer carries the Benson row the fold names')
  assert.match(String(benson.company), /Abu Auf/, 'the fold names Abu Auf but the Benson row\'s company does not')
  assert.ok(BOYCOTT_BRAND_REFERENCE.some(r => r.brand === 'Abu Auf'), 'the fold names a parent the reference does not carry')
  // Retailers and one marketplace title call Live Green an Abu Auf product; Abu Auf's own site never
  // uses the name, so the corpus keeps it unjudged and the rule must not fold it on a retailer's word.
  assert.equal(family.livegreen, undefined, 'Live Green folded on retailer evidence alone')
  for (const [child, entry] of Object.entries(family)) {
    if (child.startsWith('_')) continue
    assert.ok(entry.source && entry.why && entry.decided, child + ': a fold with no source, reason or date')
  }
})

test('every shipped prefix is one brand in the catalogue, or the exception is on record', () => {
  const family = brandFamily()
  const catalogue = JSON.parse(readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url), 'utf8'))
  const exceptions = new Set(readFileSync(new URL('../data-queue/2.10.51/prefix-brand-exceptions-2026-12-09.tsv', import.meta.url), 'utf8')
    .split('\n').filter(line => line && !line.startsWith('#') && !line.startsWith('prefix\t')).map(line => line.split('\t')[1]))
  const gtin13 = value => { const digits = String(value || '').replace(/\D/g, ''); return digits.length === 14 && digits.startsWith('0') ? digits.slice(1) : digits }
  const problems = []
  for (const row of BOYCOTT_BRAND_REFERENCE) {
    for (const prefix of row.prefixes || []) {
      const key = folded(family, canonicalBrandKey(row.brand))
      for (const product of catalogue) {
        const gtin = gtin13(product.gtin || product.barcode)
        if (gtin.length !== 13 || !gtin.startsWith(prefix)) continue
        const brand = String(product.brand || '').trim()
        if (!brand || folded(family, canonicalBrandKey(brand)) === key || exceptions.has(gtin)) continue
        problems.push(prefix + ' ' + gtin + ' ' + brand)
      }
    }
  }
  assert.deepEqual(problems, [])
})
