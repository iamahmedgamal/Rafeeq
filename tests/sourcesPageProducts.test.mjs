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
  // (17 December 2026) added 124 rows, the BX541 batch added 207 the BX701 pass added 12 and BX702 retired two duplicate rows (Veet Pure, Wilkinson), so the numbers below moved with them. BX713 added 6 more (Chocapic, Cote d'Or, Kirkland Signature, Hacendado, Kikkoman, Lee Kum Kee), BX714 reinstated Kroger and Morrisons, and BX720 added four French store and dessert brands, so the numbers below moved with them.
  // The brand deltas v11-v13 and the source-audit pass (19 December 2026) added eight rows between them, so the
  // count the page prints is 2,584 and it comes from the rows themselves, not from this number.
  // One more row landed with the 19 December source-audit pass; the number follows the rows, never the other way round.
  // 19 Dec 2026: the Dixie Mills duplicate retired into one row (BX736-001 -> BX320-003 through retired_into), so
  // 2,585 became 2,584 - 2,583 corpus rows plus the one Open Food Facts summary row. The number follows the rows.
  // Later the same day four more duplicate rows merged into one each (Friska/Freska, Betty/Beyti and two more), so
  // 2,584 became 2,580 - 2,579 corpus rows plus the one Open Food Facts summary row. The number follows the rows.
  assert.equal(data.brands.length, 2580)
  assert.equal(data.brands.filter(r => r.read).length, 2580)
  // No brand is left without a page: «صنع في مصر» and «السركه» used to print none because their first
  // source was a plain-http page on a host that also answers over https (badawygroup.net,
  // expoegypt.gov.eg). Both were switched to https on 17 December 2026 and read live, so the sources
  // page prints a link for every brand row it lists. The assertion stays so a future row that loses its
  // page has to say so here rather than quietly shipping a verdict with no link.
  assert.equal(data.brands.filter(r => !r.url).length, 0, 'every brand row prints a page')
  assert.equal(data.offSummary.count, 2561)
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
