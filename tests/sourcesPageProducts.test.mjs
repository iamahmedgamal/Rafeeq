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
  assert.equal(data.brands.length, 1667)
  assert.equal(data.brands.filter(r => r.read).length, 1667)
  assert.equal(data.brands.filter(r => !r.url).length, 6, 'six brands have no page and say so')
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
