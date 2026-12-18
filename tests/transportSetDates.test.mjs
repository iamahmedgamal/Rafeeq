import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { priceDatesFor, readRange, snapshotKey } from '../src/utils/transportPriceDates.js'

// 18 Dec 2026: two tests pinned the set's dates in their own source and broke on every rebuild, and the
// builder that changed the data never touched them. The dates now live in one fixture the builder writes;
// these guards fail the moment that fixture and the index disagree, so a stale pin cannot ride along.
const idx = JSON.parse(readFileSync(new URL('../src/data/transportPrices.index.json', import.meta.url), 'utf8'))
const fix = JSON.parse(readFileSync(new URL('./fixtures/transportSetDates.json', import.meta.url), 'utf8'))

for (const kind of ['bus', 'train']) {
  test(`the ${kind} dates in the fixture are the ones the index holds`, () => {
    const dates = priceDatesFor(idx, kind)
    const range = readRange(dates)
    assert.equal(fix[kind].travelDate, dates.travelDate, `${kind}: fixture travel date is stale`)
    assert.equal(fix[kind].readFrom, range.from, `${kind}: fixture read start is stale`)
    assert.equal(fix[kind].readTo, range.to, `${kind}: fixture read end is stale`)
    assert.equal(fix[kind].key, snapshotKey(idx, kind), `${kind}: fixture cache key is stale`)
  })
}

test('the fixture is the only place those dates are written down', () => {
  const pinned = /2026-\d\d-\d\d\|\d{4}-\d\d-\d\d\|\d{4}-\d\d-\d\d/
  for (const file of ['../tests/transportPriceDates.test.mjs', '../tests/busFares1212.test.mjs']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8')
    assert.doesNotMatch(source, pinned, `${file} pins a set key instead of reading the fixture`)
  }
})
