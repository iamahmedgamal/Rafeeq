import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadProductSourceRows } from '../src/utils/productSourceList.js'

// Ahmed, 9 Dec: every source on the one page. Products and brands are the next group. Each row keeps its own page and
// its own reading day, and a row without one says so. The big Open Food Facts set is one summary row, not 2,562 rows.
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const off = async () => JSON.parse(readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url), 'utf8'))
const offRows = await off()
const data = await loadProductSourceRows(off)

// 20 December 2026: this test carried the counts themselves (375 products, 2,580 brands, 2,561 OFF rows) and a comment
// that walked through every batch that had moved them. A number kept by hand beside data that moves is the defect; the
// counts are read from the rows now, and the page's own summary has to agree with the extract it summarizes
// (Ahmed, 20 Dec 2026).
test('every product and brand row prints its own page and reading day, and the OFF summary is the extract count', () => {
  assert.ok(data.products.length > 0, 'no product rows')
  assert.equal(data.products.filter(r => r.url).length, data.products.length, 'every product row prints a page')
  assert.equal(data.products.filter(r => r.read).length, data.products.length, 'every product row carries a reading day')
  assert.ok(data.brands.length > 0, 'no brand rows')
  assert.equal(data.brands.filter(r => r.read).length, data.brands.length, 'every brand row carries a reading day')
  // No brand is left without a page: «صنع في مصر» and «السركه» used to print none because their first
  // source was a plain-http page on a host that also answers over https (badawygroup.net,
  // expoegypt.gov.eg). Both were switched to https on 17 December 2026 and read live, so the sources
  // page prints a link for every brand row it lists. The assertion stays so a future row that loses its
  // page has to say so here rather than quietly shipping a verdict with no link.
  assert.equal(data.brands.filter(r => !r.url).length, 0, 'every brand row prints a page')
  // The page prints «N products» over the Open Food Facts set, so N is the extract's own row count - and the days it
  // prints are the days those rows carry, newest first, never a list kept beside them.
  const days = [...new Set(offRows.map(r => r.verifiedAt).filter(Boolean))].sort()
  assert.equal(data.offSummary.count, offRows.length, 'the summary counts the extract it summarizes')
  assert.equal(data.offSummary.withPage, offRows.filter(r => r.source).length)
  assert.equal(data.offSummary.read, days[days.length - 1] || '')
  assert.deepEqual(data.offSummary.earlier, days.slice(0, -1))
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
