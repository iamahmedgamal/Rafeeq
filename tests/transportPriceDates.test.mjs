import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { priceSets, priceDatesFor, readRange, snapshotKey } from '../src/utils/transportPriceDates.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const comp = readFileSync('src/components/TransportPrices.jsx', 'utf8')
const load = (mode, list) => list.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${o.file}`, 'utf8')))
// The set's dates come from the fixture the builder writes, never from this file: a pinned date breaks on
// the next rebuild and the builder would not know to change it.
const setDates = JSON.parse(readFileSync('tests/fixtures/transportSetDates.json', 'utf8'))

test('each kind is dated by its own set, never by the scalar pair', () => {
  for (const [kind, key] of [['bus', 'buses'], ['train', 'trains']]) {
    const set = idx.meta.sets[key]
    assert.ok(set && set.travelDate, 'index must carry meta.sets.' + key)
    const d = priceDatesFor(idx, kind)
    assert.equal(d.travelDate, set.travelDate, kind + ' travel date')
    assert.equal(d.fetchedAt, set.fetchedAt, kind + ' read date')
  }
})

test('the two sets really do disagree, so the rule has teeth', () => {
  // 12 Dec 2026: the live snapshot now dates both sides 2026-12-13, so the teeth have to come from a fixture - a
  // snapshot where the two dates differ, which is the case the rule exists for. The live index is still checked for
  // the property that matters: the two pairs are read from their own set, never from one another.
  const split = { meta: { sets: { buses: { travelDate: '2026-12-12', fetchedAt: '2026-12-08' }, trains: { travelDate: '2026-12-13', fetchedAt: '2026-12-12' } } } }
  assert.ok(priceSets(split).disagree)
  assert.equal(priceSets(split).trains.travelDate, '2026-12-13')
  assert.equal(priceSets(split).buses.travelDate, '2026-12-12')
  assert.equal(priceSets(idx).buses.travelDate, idx.meta.sets.buses.travelDate)
  assert.equal(priceSets(idx).trains.travelDate, idx.meta.sets.trains.travelDate)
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
  // The fixture is what shows the key separates two sets whatever the live data says.
  const split = { meta: { sets: { buses: { travelDate: '2026-12-12', fetchedAt: '2026-12-08' }, trains: { travelDate: '2026-12-13', fetchedAt: '2026-12-12' } } } }
  assert.notEqual(snapshotKey(split, 'bus'), snapshotKey(split, 'train'))
  // The key is the set's own dates, not the kind. On the live index the two sections are dated apart now (buses travel
  // 2026-12-15 read 2026-12-15, trains travel 2026-12-15 read 2026-12-14), so the keys differ and each section still
  // stores under its own storage key, so neither can read the other's cache entry.
  assert.equal(snapshotKey(idx, 'bus'), setDates.bus.key)
  assert.equal(snapshotKey(idx, 'train'), setDates.train.key)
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
