import test from 'node:test'
import assert from 'node:assert/strict'
import { UI_TEXT } from '../src/utils/uiText.js'
import { readFileSync } from 'node:fs'
import { brandForBarcode } from '../src/utils/brandPrefix.js'
import { brandPrefixConflicts, brandOverlayRow, normalizeBrandOverlay, cleanPrefixes } from '../src/utils/brandOverlay.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'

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
  assert.ok(brandOverlayRow(row('Eps', 'not-boycotted-verified', ['622000555'])))
})
test('a company whose rows disagree fails the conflict check', () => {
  const rows = [row('P1', 'not-boycotted-verified', ['622000666'], 'Parent'), row('P2', 'albadeel-boycott-list', [], 'Parent')]
  assert.ok(brandPrefixConflicts(rows).some(p => /different verdict kinds/.test(p)))
})
test('bundled reference and overlay with conflicts are checked', () => {
  assert.deepEqual(brandPrefixConflicts(BOYCOTT_BRAND_REFERENCE), [])
  assert.equal(normalizeBrandOverlay({ schemaVersion: 1, rows: [row('Fine', 'albadeel-boycott-list', ['622000777']), row('Zed', 'albadeel-boycott-list', ['622000777'])] }), null)
})
test('screen shows one message for an unknown barcode', () => {
  const s = readFileSync(new URL('../src/components/ProductsDirectory.jsx', import.meta.url), 'utf8')
  assert.ok(!s.includes("الباركود ده مش عندنا. ابلّغ عنه"))
  assert.ok(!s.includes("مش في بياناتنا"))
  // The empty-state sentence is a نصوص key now; assert the key renders and the text it ships.
  assert.match(s, /tx\('products-not-added'\)/)
  assert.equal(UI_TEXT['products-not-added'], 'المنتج ده لسه مضافش')
  assert.match(s, /brandForBarcode\(exact, brandRows\)/)
})
