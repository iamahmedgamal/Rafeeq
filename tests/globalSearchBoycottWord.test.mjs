import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex, foldSearchText, searchGlobalIndex } from '../src/utils/globalSearch.js'

// C4, first of its three places: the word a person uses for this surface, «مقاطعة», was in no record, so
// both «مقاطعة» and «منتجات مقاطعة» returned nothing across 375 product rows. A keyword changes what the
// search finds, never what a row says: the verdicts and their sources are untouched by this.
const index = buildGlobalSearchIndex({})
const hits = q => searchGlobalIndex(index, foldSearchText(q))

test('the boycott word finds the product rows', () => {
  for (const q of ['مقاطعة', 'مقاطعه', 'منتجات مقاطعة']) {
    const rows = hits(q)
    assert.ok(rows.length > 0, `${q} finds rows`)
    assert.ok(rows.every(r => r.group === 'products'), `${q} only returns product rows`)
  }
})

test('a product row still opens the product it names', () => {
  for (const r of hits('مقاطعة').slice(0, 20)) {
    assert.equal(r.intent.query, r.title, `${r.title} opens its own record`)
  }
})
