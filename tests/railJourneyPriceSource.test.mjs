import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

// The trains tab showed one train number at two prices: the finder read the saved price catalogue and the list
// under it read the dated read. One source prints money on that tab, and it is the dated read.

test('the trains tab carries one priced list: the dated read', () => {
  const t = read('src/components/Transit.jsx')
  const trains = t.slice(t.indexOf("{sub==='trains'&&<div"), t.indexOf("{sub==='intercity'&&"))
  assert.ok(trains.includes('EnrDatedSamples'), 'the dated read is on the tab')
  assert.ok(trains.includes('RailJourneyFinder'), 'and the finder is beside it')
  assert.equal(trains.includes('TransportPrices'), false, 'the price catalogue is not a third surface here')
})

test('the price catalogue stays on the surface it belongs to', () => {
  const t = read('src/components/Transit.jsx')
  assert.equal((t.match(/<TransportPrices/g) || []).length, 1)
  assert.match(t, /<TransportPrices kind="bus"\/>/)
})

test('the dated read is the only thing on the tab that prints a fare', () => {
  const dated = read('src/components/EnrDatedSamples.jsx')
  assert.match(dated, /row\.fares\.map\(/)
  assert.ok(dated.includes('ج.م'), 'the dated read prints the fare with its class')
  const finder = read('src/components/RailJourneyFinder.jsx')
  assert.equal(finder.includes('ج.م'), false, 'the finder prints none')
})

test('the finder still filters by class, which is a fact about the train, not a price', () => {
  const finder = read('src/components/RailJourneyFinder.jsx')
  assert.ok(finder.includes('serviceClassAr'), 'the class list still comes from the catalogue')
  assert.match(finder, /الدرجة/)
})
