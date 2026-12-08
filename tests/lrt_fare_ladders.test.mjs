import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { lrtOrMonorailFare, solveLrtOrMonorailRoute, LRT_AND_MONORAIL } from '../src/data/transit.js'

test('LRT fare ladder 10/15/20 matches its fare table', () => {
  const l = [1, 3, 4, 7, 8, 20].map(n => lrtOrMonorailFare('lrt', n))
  assert.deepEqual(l, [10, 10, 15, 15, 20, 20])
})

test('east monorail has no published fare: no official page carries it, so null everywhere', () => {
  const l = [1, 5, 6, 10, 11, 15, 16, 22].map(n => lrtOrMonorailFare('monorail_east', n))
  assert.deepEqual(l, [null, null, null, null, null, null, null, null])
  const east = LRT_AND_MONORAIL.find(n => n.id === 'monorail_east')
  assert.equal(east.fares, null)
  assert.equal(east.faresUnannounced, true)
  assert.equal(east.faresPageUrl, 'https://cairo.gov.eg/ar/governorate-services/transportation-services/monorail/')
  assert.equal(east.faresPageReadAt, '2026-12-09')
  const names = east.stations.map(s => s.name)
  assert.equal(solveLrtOrMonorailRoute('monorail_east', names[0], names[2]).fare, null)
  assert.match(fs.readFileSync('src/components/Transit.jsx', 'utf8'), /lrt-fare-unannounced/)
})

test('west monorail has no announced fare: null, and the screen says so instead of null/NaN', () => {
  assert.equal(lrtOrMonorailFare('monorail_west', 5), null)
  const names = LRT_AND_MONORAIL.find(n => n.id === 'monorail_west').stations.map(s => s.name)
  const r = solveLrtOrMonorailRoute('monorail_west', names[0], names[2])
  assert.equal(r.fare, null)
  assert.match(fs.readFileSync('src/components/Transit.jsx', 'utf8'), /تعريفة \{lrtSolved\.operatorLabel\} مش معلنة على صفحة رسمية/)
})

test('solver uses the ladder', () => {
  const lrt = LRT_AND_MONORAIL.find(n => n.id === 'lrt').stations.map(s => s.name)
  const r = solveLrtOrMonorailRoute('lrt', lrt[0], lrt[2])
  assert.equal(r.fare, lrtOrMonorailFare('lrt', r.count))
})

test('a trip that ends at the monorail interchange prices its own operator only', () => {
  const east = LRT_AND_MONORAIL.find(n => n.id === 'monorail_east')
  const lrt = LRT_AND_MONORAIL.find(n => n.id === 'lrt')
  const shared = lrt.stations.map(s => s.name).filter(name => east.stations.some(s => s.name === name))
  assert.deepEqual(shared, ['مدينة الفنون والثقافة'], 'the two networks no longer meet at one named station; update this test')
  const r = solveLrtOrMonorailRoute('lrt', 'عدلي منصور', 'مدينة الفنون والثقافة')
  assert.equal(r.fare, 20)
  assert.equal(r.operatorLabel, 'القطار الكهربائي')
  assert.deepEqual(r.interchangeStations, ['مدينة الفنون والثقافة'])
  assert.equal(r.otherFareUnpublished, true)
  const plain = solveLrtOrMonorailRoute('lrt', 'عدلي منصور', 'بدر')
  assert.deepEqual(plain.interchangeStations, [])
  assert.equal(plain.otherFareUnpublished, false)
  assert.match(fs.readFileSync('src/components/Transit.jsx', 'utf8'), /lrt-interchange-note/)
})
