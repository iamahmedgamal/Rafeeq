import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { routePriceValid, routePriceLabel } from '../src/utils/routePrice.js'

const d = JSON.parse(readFileSync('src/data/transportPrices.json', 'utf8'))

test('every transport price row carries startFrom with travel and fetch dates, and renders a label', () => {
  assert.equal(d.trains.length, 10315); assert.equal(d.buses.length, 941)
  for (const r of [...d.trains, ...d.buses]) {
    assert.ok(routePriceValid(r), r.id)
    assert.ok(routePriceLabel(r).includes('مش سعر ثابت'), r.id)
    assert.match(r.sourceUrl, /^https:\/\//, r.id)
  }
})

test('SuperJet rows are not included (English station names only), and no Arabic type or name is guessed', () => {
  assert.ok(d.buses.every(r => r.id.startsWith('gobus-') && r.originAr && r.destinationAr))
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
