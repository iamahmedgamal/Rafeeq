import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadProductSourceRows } from '../src/utils/productSourceList.js'

// Ahmed, 9 Dec: every source on the one page. Products and brands are the next group. Each row keeps its own page and
// its own reading day, and a row without one says so. The big Open Food Facts set is one summary row, not 2,562 rows.
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const off = async () => JSON.parse(readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url), 'utf8'))
const data = await loadProductSourceRows(off)

test('the product and brand counts are pinned to the data', () => {
  assert.equal(data.products.length, 375)
  assert.equal(data.products.filter(r => r.url).length, 375)
  assert.equal(data.products.filter(r => r.read).length, 375)
  // 1,997 brand rows from the corpus plus the one Open Food Facts summary row. The BX601 verdict batch
  // (17 December 2026) added 124 rows, the BX541 batch added 207 the BX701 pass added 12 and BX702 retired two duplicate rows (Veet Pure, Wilkinson), so the numbers below moved with them.
  assert.equal(data.brands.length, 2008)
  assert.equal(data.brands.filter(r => r.read).length, 2008)
  // Three brands have no page and say so: «صنع في مصر» and «السركه», whose first source is a plain-http
  // page on a host that serves no TLS (badawygroup.net, expoegypt.gov.eg — both already in the
  // brand-reference allowlist), so the sources page prints no link even though the row cites a page; and
  // Puritan's Pride, whose citation was removed as wrong in BX-CITE-01 and whose verdict is held for a
  // decision (its owner is Nestlé Health Science, which does not support the US-parent basis it carries).
  // Flake and Milky Way left this set on 17 December 2026 (BX702) with real pages, and the duplicate
  // Veet Pure and Wilkinson rows were retired into the rows that already answered them.
  assert.equal(data.brands.filter(r => !r.url).length, 3, 'three brands have no page and say so')
  assert.equal(data.offSummary.count, 2562)
  assert.equal(data.offSummary.read, '2026-12-01')
  assert.deepEqual(data.offSummary.earlier, ['2026-11-21', '2026-11-22', '2026-11-26'])
})

test('the page loads the sets on demand and prints a missing page or day as missing', () => {
  assert.ok(page.includes('data-testid="sources-products"'))
  assert.ok(page.includes("import('../data/productsOpenFoodFacts.json')"))
  assert.ok(page.includes("'مفيش صفحة'") && page.includes("'مفيش تاريخ'"))
  assert.ok(!/20\d\d-\d\d-\d\d/.test(page), 'no date is written into the component')
})

test('every verdict page stays with its own product: 244 products, 66 different pages, the name links to it', () => {
  assert.equal(data.products.filter(r => r.verdict).length, 244)
  assert.equal(new Set(data.products.map(r => r.verdict).filter(Boolean)).size, 66)
  assert.ok(page.includes('<a href={r.verdict}'), 'the product name is the link to its verdict page')
  assert.ok(!page.includes('prod.shared'), 'no section line speaks for the products')
})

test('ownership pages stay on their rows: 119 products, and 16 brands with their own day', () => {
  assert.equal(data.products.flatMap(r => r.extras.filter(x => x.kind === 'ownership')).length, 119)
  assert.ok(data.products.every(r => r.extras.every(x => x.read === '')), 'a product extra carries no day of its own')
  const own = data.brands.filter(r => r.extras.length)
  assert.equal(own.length, 16)
  assert.ok(own.every(r => /^\d{4}-\d\d-\d\d$/.test(r.extras[0].read)), 'a brand ownership page keeps its own day')
})
