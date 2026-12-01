import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { routePriceValid, routePriceLabel } from '../src/utils/routePrice.js'

const d = JSON.parse(readFileSync('src/data/transportPrices.json', 'utf8'))

test('every transport price row carries startFrom with travel and fetch dates, and renders a label', () => {
  assert.equal(d.trains.length, 19393); assert.equal(d.buses.length, 1048)
  for (const r of [...d.trains, ...d.buses]) {
    assert.ok(routePriceValid(r), r.id)
    assert.ok(routePriceLabel(r).includes('مش سعر ثابت'), r.id)
    assert.match(r.sourceUrl, /^https:\/\//, r.id)
  }
})

test('SuperJet rows keep operator English names with Arabic only where sourced, never guessed', () => {
  const sj = d.buses.filter(r => r.id.startsWith('superjet-'))
  assert.equal(sj.length, 107)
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
  assert.deepEqual([...stationAr].sort(), ['الرويسات', 'عبد المنعم رياض', 'محرم بك'])
  assert.equal(sj.filter(r => r.originStationAr || r.destinationStationAr).length, 29)
  assert.ok(d.trains.every(r => r.originAr && r.destinationAr && r.trainNumber))
  // missing trainTypeAr stays absent, never filled with a placeholder
  assert.ok(d.trains.every(r => !('trainTypeAr' in r) || (typeof r.trainTypeAr === 'string' && r.trainTypeAr.trim().length > 1)))
  assert.ok(d.trains.some(r => !('trainTypeAr' in r)))
})

test('the asset is loaded on demand and not imported statically anywhere', () => {
  const ui = readFileSync('src/components/TransportPrices.jsx', 'utf8')
  assert.ok(ui.includes("import('../data/transportPrices.json')"))
  assert.ok(!/^import .*transportPrices/m.test(ui))
  assert.ok(!/transportPrices/.test(readFileSync('src/data/transit.js', 'utf8')))
})
