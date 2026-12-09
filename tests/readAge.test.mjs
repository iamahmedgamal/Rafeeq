import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readAgeAr, dmyAge } from '../src/utils/readAge.js'
import { arabicCount, STATION_COUNT, TRIP_COUNT, BETWEEN_COUNT } from '../src/utils/arabicCount.js'

const now = Date.parse('2026-12-08T15:00:00+02:00')

test('a read date says how old it is, in words that come from the date itself', () => {
  assert.equal(readAgeAr('2026-11-22', now), 'قبل 16 يوم')
  assert.equal(readAgeAr('2026-12-07', now), 'امبارح')
  assert.equal(readAgeAr('2026-12-06', now), 'قبل يومين')
  assert.equal(readAgeAr('2026-12-01', now), 'قبل 7 أيام')
  assert.equal(readAgeAr('2026-10-08', now), 'قبل شهرين')
  assert.equal(readAgeAr('2026-12-08', now), 'النهارده')
  assert.equal(dmyAge('2026-11-22', now), '22 نوفمبر 2026، قبل 16 يوم')
})

test('counts on the transit screen take their own noun', () => {
  assert.equal(arabicCount(1, STATION_COUNT), '1 محطة')
  assert.equal(arabicCount(2, STATION_COUNT), '2 محطتين')
  assert.equal(arabicCount(5, STATION_COUNT), '5 محطات')
  assert.equal(arabicCount(22, STATION_COUNT), '22 محطة')
  assert.equal(arabicCount(3, TRIP_COUNT), '3 رحلات')
  assert.equal(arabicCount(30, TRIP_COUNT), '30 رحلة')
  assert.equal(arabicCount(1, BETWEEN_COUNT), '1 محطة بينية')
  assert.equal(arabicCount(8, BETWEEN_COUNT), '8 محطات بينية')
})

test('no transit count is printed as a bare number with a noun after it', () => {
  const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  const summary = readFileSync(new URL('../src/components/MetroRouteSummary.jsx', import.meta.url), 'utf8')
  for (const bare of ['{t.count} محطة', '{tripLogs.length} رحلة', '{tripLogArchive.count} رحلة', '{BRT_ROUTE.stations.length} محطة', '{brtSolved.count} محطة']) {
    assert.ok(!transit.includes(bare), bare)
  }
  assert.ok(!summary.includes('} محطات بينية'))
  assert.ok(summary.includes('arabicCount(leg.stations.length - 2,BETWEEN_COUNT)'))
})

test('every read date on the transit screen carries its age', () => {
  const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.ok(!transit.includes('dmy(m.observedOn)'))
  assert.ok(transit.includes('dmyAge(m.observedOn)'))
  // The train sample moved out of the train list into its own panel, so the read date that used to sit in the
  // list is checked where it is printed now: the panel shows the day it was read together with how old it is.
  const samples = readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')
  assert.ok(samples.includes('{dmyAge(evidence.readOn)}'), 'the recorded sample prints its read date with its age')
  assert.ok(!samples.includes('isoToDmy(evidence.readOn)'), 'a read date without its age is not enough')
})
