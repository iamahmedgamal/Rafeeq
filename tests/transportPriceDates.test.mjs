import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { priceSets, priceDatesFor, snapshotKey } from '../src/utils/transportPriceDates.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const comp = readFileSync('src/components/TransportPrices.jsx', 'utf8')

test('each kind is dated by its own set, never by the scalar pair', () => {
  for (const [kind, key] of [['bus', 'buses'], ['train', 'trains']]) {
    const set = idx.meta.sets[key]
    assert.ok(set && set.travelDate, 'index must carry meta.sets.' + key)
    const d = priceDatesFor(idx, kind)
    assert.equal(d.travelDate, set.travelDate, kind + ' travel date')
    assert.equal(d.fetchedAt, set.fetchedAt, kind + ' read date')
  }
})

test('the two sets really do disagree in this snapshot, so the rule has teeth', () => {
  assert.notEqual(idx.meta.travelDate, idx.meta.sets.trains.travelDate)
  assert.ok(priceSets(idx).disagree)
})

test('every set the index carries is covered by priceSets', () => {
  const s = priceSets(idx)
  for (const key of Object.keys(idx.meta.sets)) {
    assert.equal(s[key].travelDate, idx.meta.sets[key].travelDate, key)
    assert.equal(s[key].fetchedAt, idx.meta.sets[key].fetchedAt, key)
  }
})

test('the cache key differs between two sets with different dates', () => {
  assert.notEqual(snapshotKey(idx, 'bus'), snapshotKey(idx, 'train'))
})

test('trains are never dated from the scalar pair when the set is missing', () => {
  const noSet = { meta: { travelDate: '2026-12-07', fetchedAt: '2026-12-05', sets: {} } }
  assert.equal(priceDatesFor(noSet, 'train').travelDate, '')
  assert.equal(priceDatesFor(noSet, 'bus').travelDate, '2026-12-07')
})

test('the component never reads the scalar dates directly', () => {
  assert.ok(!/index\.meta\.travelDate/.test(comp), 'TransportPrices.jsx must not read index.meta.travelDate; use priceDatesFor')
  assert.ok(!/index\.meta\.fetchedAt/.test(comp), 'TransportPrices.jsx must not read index.meta.fetchedAt; use priceDatesFor')
})

test('the component names both sets when their dates differ', () => {
  assert.ok(/disagree/.test(comp), 'the amber line must name both sets when they disagree')
})
