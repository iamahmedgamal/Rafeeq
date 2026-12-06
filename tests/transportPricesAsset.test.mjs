import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { routePriceValid, routePriceLabel } from '../src/utils/routePrice.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const load = (mode, list) => list.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${o.file}`, 'utf8')))
const d = { trains: load('train', idx.trains.origins), buses: load('bus', idx.buses.origins) }

test('index is small, every chunk exists, row counts match, and no stray chunk files', () => {
  assert.ok(statSync('src/data/transportPrices.index.json').size < 100000)
  for (const [mode, list] of [['train', idx.trains.origins], ['bus', idx.buses.origins]]) {
    const files = readdirSync(`src/data/transportPrices/${mode}`).sort()
    assert.deepEqual(files, list.map(o => o.file).sort())
    for (const o of list) assert.equal(JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${o.file}`, 'utf8')).length, o.rows)
  }
  // Index agrees with the files it points at, rather than pinning a total that grows every
  // refresh: the ENR read of 2026-12-08 took trains from 19,393 to 19,891 and an exact number
  // here fails for the best possible reason. The agreement is the assertion that matters.
  assert.equal(idx.trains.origins.reduce((a, o) => a + o.rows, 0), d.trains.length)
  assert.equal(idx.buses.origins.reduce((a, o) => a + o.rows, 0), d.buses.length)
})

test('every transport price row carries startFrom with travel and fetch dates, and renders a label', () => {
  assert.ok(d.trains.length >= 19000, 'trains: ' + d.trains.length); assert.ok(d.buses.length >= 1000, 'buses: ' + d.buses.length)
  for (const r of [...d.trains, ...d.buses]) {
    assert.ok(routePriceValid(r), r.id)
    assert.ok(routePriceLabel(r).includes('مش سعر ثابت'), r.id)
    assert.match(r.sourceUrl, /^https:\/\//, r.id)
  }
})

test('SuperJet rows keep operator English names with Arabic only where sourced, never guessed', () => {
  const sj = d.buses.filter(r => r.id.startsWith('superjet-'))
  assert.equal(sj.length, 83)
  assert.ok(d.buses.every(r => (r.id.startsWith('gobus-') && r.originAr && r.destinationAr) || r.id.startsWith('superjet-')))
  // Arabic city names present on all rows except the El Tor side, which stays English-only by design
  for (const r of sj) {
    assert.ok(r.origin && r.destination, r.id)
    if (/El Tor/.test(r.origin)) assert.equal(r.originAr ?? null, null, r.id)
    else assert.ok(r.originAr, r.id)
    if (/El Tor/.test(r.destination)) assert.equal(r.destinationAr ?? null, null, r.id)
    else assert.ok(r.destinationAr, r.id)
  }
  // station-level Arabic exists only for the 3 stations matched by name, never invented for others
  const stationAr = new Set(sj.flatMap(r => [r.originStationAr, r.destinationStationAr].filter(Boolean)))
  assert.deepEqual([...stationAr].sort(), ['الرويسات', 'عبد المنعم رياض'])
  assert.equal(sj.filter(r => r.originStationAr || r.destinationStationAr).length, 10)
  assert.ok(d.trains.every(r => r.originAr && r.destinationAr && r.trainNumber))
  // A missing train type stays absent or null, never a placeholder: null is the documented
  // "no type" value and the row line omits it, so the rule is about not shipping "" or "-",
  // not about the key being present. 57 of the 498 ENR rows carry it as null.
  assert.ok(d.trains.every(r => r.trainTypeAr == null || (typeof r.trainTypeAr === 'string' && r.trainTypeAr.trim().length > 1)))
  assert.ok(d.trains.some(r => !('trainTypeAr' in r)))
})

test('chunks are lazy-loaded per origin and never imported statically', () => {
  const ui = readFileSync('src/components/TransportPrices.jsx', 'utf8')
  assert.ok(ui.includes("import.meta.glob('../data/transportPrices/*/*.json')"))
  assert.ok(ui.includes('transportPrices.index.json'))
  assert.ok(!/^import .*transportPrices/m.test(ui))
  // cache key carries the snapshot stamp, a failed load is dropped from the memory cache, and localStorage stays small
  // The cache key is built from the per-kind snapshot dates, never from the scalar pair: the scalar
  // pair is the bus values only. Naming the literal scalar reads pinned the defect in place, so the
  // assertion names the guarantee instead.
  assert.ok(/loadChunk\(snapshotKey\(index,mode\)/.test(ui))
  assert.ok(/chunkCache\.delete\(key\)/.test(ui))
  assert.ok(/const LS_MAX=4\b/.test(ui))
  assert.ok(!/transportPrices/.test(readFileSync('src/data/transit.js', 'utf8')))
})
