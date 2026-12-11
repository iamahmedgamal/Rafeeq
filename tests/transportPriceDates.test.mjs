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
  for (const key of ['buses', 'trains']) {
    assert.equal(s[key].travelDate, idx.meta.sets[key].travelDate, key)
    assert.equal(s[key].fetchedAt, idx.meta.sets[key].fetchedAt, key)
  }
  // the per-date bus pairs are the same pairs the sets themselves carry
  for (const d of idx.buses.dates) {
    const pair = s.busesDates.find(x => x.date === d)
    assert.ok(pair, d)
    assert.equal(pair.travelDate, idx.meta.sets.busesByDate[d].travelDate, d)
    assert.equal(pair.fetchedAt, idx.meta.sets.busesByDate[d].fetchedAt, d)
  }
})

test('the read range matches the read dates actually in each set\'s own chunks', () => {
  const sets = [['train', idx.trains.origins, priceDatesFor(idx, 'train')], ...idx.buses.dates.map(d => ['bus', idx.buses.sets[d].origins, priceDatesFor(idx, 'bus', d)])]
  for (const [mode, origins, dates] of sets) {
    const rows = load(mode, origins)
    const read = [...new Set(rows.map(r => String(r.priceFetchedAt)))].sort()
    const rr = readRange(dates)
    assert.equal(rr.from, read[0], mode + ' first read date')
    assert.equal(rr.to, read[read.length - 1], mode + ' last read date')
    assert.equal(rr.single, read.length === 1, mode + ' single vs range')
  }
})

test('the bus section opens on the newest travel date the index holds, not the first in the list', () => {
  const newest = idx.buses.dates.slice().sort().slice(-1)[0]
  assert.equal(priceDatesFor(idx, 'bus').travelDate, newest)
  assert.equal(priceSets(idx).buses.travelDate, newest)
  assert.equal(idx.meta.sets.buses.travelDate, newest)
})

test('a single-dated set prints one date, never a range of one', () => {
  const one = { meta: { sets: { buses: { travelDate: '2026-12-02', fetchedAt: '2026-11-30' } } } }
  const rr = readRange(priceDatesFor(one, 'bus'))
  assert.equal(rr.single, true)
  assert.equal(rr.from, rr.to)
})

test('the 07/12 bus set is read across two days, so it says a range and not one date', () => {
  const rr = readRange(priceDatesFor(idx, 'bus', '2026-12-07'))
  assert.equal(rr.single, false)
  assert.equal(rr.from, '2026-12-05')
  assert.equal(rr.to, '2026-12-06')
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
