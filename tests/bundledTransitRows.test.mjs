import test from 'node:test'
import assert from 'node:assert/strict'
import { BUNDLED_TRANSIT_KINDS, bundledTransitRows, bundledTransitCounts, filterBundledTransit, foldBundledQuery, sourceLabel } from '../src/admin/bundledTransitRows.js'

test('every bundled kind returns rows with a stable id and a title', () => {
  for (const kind of BUNDLED_TRANSIT_KINDS) {
    const rows = bundledTransitRows(kind)
    assert.ok(rows.length > 0, `${kind} is empty`)
    for (const row of rows.slice(0, 50)) {
      assert.equal(row.kind, kind)
      assert.ok(row.id, `${kind} row without an id`)
      assert.ok(row.title || row.id, `${kind} row without a title`)
    }
    const ids = new Set(rows.map(r => r.id))
    assert.equal(ids.size, rows.length, `${kind} repeats an id`)
  }
})

test('counts match the tables the screen draws', () => {
  const counts = bundledTransitCounts()
  for (const kind of BUNDLED_TRANSIT_KINDS) assert.equal(counts[kind], bundledTransitRows(kind).length)
})

test('an empty query keeps every row and a query narrows it', () => {
  const rows = bundledTransitRows('microbus')
  assert.equal(filterBundledTransit(rows, '').length, rows.length)
  assert.equal(filterBundledTransit(rows, '   ').length, rows.length)
  const sample = rows.find(r => r.title.length > 6)
  const needle = sample.title.split(' ')[0]
  const narrowed = filterBundledTransit(rows, needle)
  assert.ok(narrowed.length > 0 && narrowed.length <= rows.length)
  assert.ok(narrowed.some(r => r.id === sample.id))
})

test('the search folds alef, yaa, taa marbuta and diacritics', () => {
  assert.equal(foldBundledQuery('أحمد'), foldBundledQuery('احمد'))
  assert.equal(foldBundledQuery('الطوايلة'), foldBundledQuery('الطوايله'))
  assert.equal(foldBundledQuery('مُصطفى'), foldBundledQuery('مصطفي'))
})

// Re-pinned 2026-12-20. This test used to require at least one row whose fare said it was only a suggestion. The owner
// then decided a microbus line carries no fare at all: the official tariff is not what a driver charges, and a number
// printed next to the line is a number the customer will not pay (the reason sits beside fare in
// src/admin/bundledTransitRows.js). The rule that survives is the one the test was protecting: a fare never appears
// without being true, so the field stays and every microbus row leaves it empty.
test('a microbus line carries no fare, because the official tariff is not what drivers charge', () => {
  const rows = bundledTransitRows('microbus')
  assert.ok(rows.length > 0)
  assert.ok(rows.every(r => 'fare' in r))
  assert.deepEqual(rows.filter(r => String(r.fare).trim()), [])
})

test('the source column names the site, and an unknown host keeps its own name', () => {
  assert.equal(sourceLabel('https://www.akhbarelyom.com/news/newdetails/4921011/1/x'), 'أخبار اليوم')
  assert.equal(sourceLabel('https://www.giza.gov.eg/'), 'محافظة الجيزة')
  assert.equal(sourceLabel('https://example.org/a'), 'example.org')
  assert.equal(sourceLabel(''), '')
})
