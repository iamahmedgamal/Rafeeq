import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {railKey, railStations, searchRailJourneys} from '../src/utils/railJourneySearch.js'

// 20 Dec 2026: the index carries today and tomorrow and a file name carries its own day, so a fixed name is a name that
// disappears - this read train-01.json until 19 December left the index. It now takes the first file of the newest dated
// train set the index carries, so it follows the data instead of pinning one day of it.
const index = JSON.parse(await readFile(new URL('../public/data/transport-prices.index.json', import.meta.url), 'utf8'))
const trainDays = Object.keys(index.meta.sets.trainsByDate).sort()
const newestTrain = index.meta.sets.trainsByDate[trainDays[trainDays.length - 1]]
const rows = JSON.parse(await readFile(new URL(`../public/data/transportPrices/train/${newestTrain.files[0].name}`, import.meta.url), 'utf8'))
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
  // The number comes from the file, typed in Arabic digits: 187 was pinned here until 30 Dec 2026, when the read of
  // 2026-12-31 recorded it from other stations and this station's file no longer carried it.
  const number = String(rows.find(row => (row.stopsAr || []).length > 2).trainNumber)
  const byNumber = searchRailJourneys(rows, {number: number.replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit])})
  assert.ok(byNumber.length > 0)
  assert.ok(byNumber.every(journey => journey.trainNumber === number))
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
  // The list is the row's own slice between the two stations, so it follows the data: what must hold is that it opens
  // at the boarding station, ends at the alighting one, and is the row's stops rather than an invented route.
  assert.equal(trip.stopsAr[0], 'قنا')
  assert.equal(trip.stopsAr[trip.stopsAr.length - 1], 'الاقصر')
  assert.ok(trip.stopsAr.length >= 2, 'the slice spans at least the two stations')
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
