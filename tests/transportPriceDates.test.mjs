import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { priceSets, priceDatesFor, readRange, snapshotKey } from '../src/utils/transportPriceDates.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const comp = readFileSync('src/components/TransportPrices.jsx', 'utf8')
const load = (mode, list) => list.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${o.file}`, 'utf8')))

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
  assert.notEqual(idx.meta.sets.buses.travelDate, idx.meta.sets.trains.travelDate)
  assert.ok(priceSets(idx).disagree)
})

test('every set the index carries is covered by priceSets', () => {
  const s = priceSets(idx)
  for (const key of Object.keys(idx.meta.sets)) {
    assert.equal(s[key].travelDate, idx.meta.sets[key].travelDate, key)
    assert.equal(s[key].fetchedAt, idx.meta.sets[key].fetchedAt, key)
  }
})

test('the read range matches the read dates actually in the chunks', () => {
  for (const [mode, key] of [['train', 'trains'], ['bus', 'buses']]) {
    const rows = load(mode, idx[key].origins)
    const dates = [...new Set(rows.map(r => String(r.priceFetchedAt)))].sort()
    const rr = readRange(priceDatesFor(idx, mode === 'train' ? 'train' : 'bus'))
    assert.equal(rr.from, dates[0], mode + ' first read date')
    assert.equal(rr.to, dates[dates.length - 1], mode + ' last read date')
    assert.equal(rr.single, dates.length === 1, mode + ' single vs range')
  }
})

test('a single-dated set prints one date, never a range of one', () => {
  const rr = readRange(priceDatesFor(idx, 'bus'))
  assert.equal(rr.single, true)
  assert.equal(rr.from, rr.to)
})

test('a set read on three or more dates reports a range covering all of them', () => {
  const three = { meta: { sets: { trains: { travelDate: '2026-12-02', fetchedAt: '2026-11-30', fetchedFrom: '2026-11-30', fetchedTo: '2026-12-03' } } } }
  const rr = readRange(priceDatesFor(three, 'train'))
  assert.equal(rr.single, false)
  assert.equal(rr.from, '2026-11-30')
  assert.equal(rr.to, '2026-12-03')
})

test('a set with no range falls back to its single fetchedAt', () => {
  const old = { meta: { sets: { trains: { travelDate: '2026-12-02', fetchedAt: '2026-11-30' } } } }
  const rr = readRange(priceDatesFor(old, 'train'))
  assert.equal(rr.single, true)
  assert.equal(rr.from, '2026-11-30')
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

test('the component names both sets when their dates differ and renders the read range', () => {
  assert.ok(/disagree/.test(comp), 'the amber line must name both sets when they disagree')
  assert.ok(/read\.single/.test(comp), 'the amber line must print one date when the set is single-dated')
})
