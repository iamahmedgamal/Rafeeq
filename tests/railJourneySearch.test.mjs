import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {railKey, railStations, searchRailJourneys} from '../src/utils/railJourneySearch.js'

const rows = JSON.parse(await readFile(new URL('../src/data/transportPrices/train/train-01.json', import.meta.url), 'utf8'))
// The row that carries both stations on its own stop list, which is the case the finder has to answer without a
// printed fare for the shorter hop.
const sample = rows.find(row => {
  const keys = (row.stopsAr || []).map(railKey)
  const boarding = keys.indexOf('قنا')
  return boarding >= 0 && keys.indexOf('الاقصر') > boarding
})

test('a station or train number is matched whatever digits or spelling it was typed in', () => {
  assert.equal(railKey('٨۸'), '88')
  assert.equal(railKey('أسيوط'), railKey('اسيوط'))
  const byNumber = searchRailJourneys(rows, {number: '١٨٧'})
  assert.ok(byNumber.length > 0)
  assert.ok(byNumber.every(journey => journey.trainNumber === '187'))
  assert.ok(byNumber.some(journey => journey.stopsAr.length > 2))
})

test('a station the sample never recorded cannot be offered or found', () => {
  const stations = railStations(rows)
  assert.ok(stations.includes('ابوتشت'))
  assert.ok(!stations.includes('محطة مش موجودة'))
  assert.deepEqual(searchRailJourneys(rows, {from: 'محطة مش موجودة', to: 'اسوان'}), [])
})

test('a station pair keeps its own classes and never borrows another departure', () => {
  const journeys = searchRailJourneys(rows, {from: 'ابوتشت', to: 'اسوان'})
  assert.ok(journeys.length > 0)
  const fast = journeys.find(journey => journey.trainNumber === '88')
  assert.deepEqual(fast.fares.map(fare => fare.startFrom).sort((a, b) => a - b), [210, 290])
  assert.equal(fast.departAr, '05:39')
  const oneClass = searchRailJourneys(rows, {from: 'ابوتشت', to: 'اسوان', fareClass: 'أولى مكيفة'})
  assert.ok(oneClass.every(journey => journey.fares.every(fare => fare.serviceClassAr === 'أولى مكيفة')))
  assert.deepEqual(searchRailJourneys(rows, {from: 'اسوان', to: 'ابوتشت'}), [])
})

test('a train that passes both stations is shown as stops only, without the full-route price or times', () => {
  const trip = searchRailJourneys([sample], {from: 'قنا', to: 'الأقصر'})[0]
  assert.ok(trip.segmentOnly)
  assert.deepEqual(trip.stopsAr, ['قنا', 'قفط', 'قوص', 'الاقصر'])
  assert.deepEqual(trip.fares, [])
  assert.equal(trip.departAr, undefined)
  assert.deepEqual(searchRailJourneys([sample], {from: 'الأقصر', to: 'قنا'}), [])
})

test('sorting by price puts the cheapest recorded fare first and leaves the rest in time order', () => {
  const byPrice = searchRailJourneys(rows, {from: 'ابوتشت', to: 'اسوان', sort: 'price'})
  const lowest = journey => Math.min(...journey.fares.map(fare => fare.startFrom))
  assert.deepEqual(byPrice.map(lowest), [...byPrice.map(lowest)].sort((a, b) => a - b))
  const byTime = searchRailJourneys(rows, {from: 'ابوتشت', to: 'اسوان'})
  assert.deepEqual(byTime.map(journey => journey.departAr), [...byTime.map(journey => journey.departAr)].sort())
})
