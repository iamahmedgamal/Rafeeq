// A dashboard train price may replace the bundled sample's price for the train number it names, and only when it can
// name the page and the day it was read from. Anything else leaves the sample exactly as it was.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fareText, mergeTrainSample, trainCloudRows } from '../src/utils/trainSampleRows.js'

const TODAY = '2026-12-09'
const sample = {
  '2026-11-23': {
    'CAIRO->ALEX': [
      { no: '965', dep: '2026-11-23T07:15:00.000+02:00', arr: '2026-11-23T09:55:00.000+02:00', fares: [['AC 2', 120], ['GA 2', 50]] },
      { no: '967', dep: '2026-11-23T09:30:00.000+02:00', arr: '2026-11-23T12:15:00.000+02:00', fares: [['AC 2', 130]] }
    ]
  }
}
const cloud = (extra = {}) => ({ type: 'train', no: '965', price: '150', priceVerifiedAt: '2026-12-08', priceSourceUrl: 'https://obs.enr.gov.eg/booking', trainClass: 'AC 2', ...extra })

test('a sourced, dated dashboard price replaces that train number\'s price and keeps the other classes', () => {
  const { dates, accepted, rejected } = mergeTrainSample(sample, [cloud()], { today: TODAY })
  const rows = dates['2026-11-23']['CAIRO->ALEX']
  assert.equal(rows[0].fares[0][1], '150')
  assert.equal(rows[0].fares[0][2].date, '2026-12-08', 'the fare carries the day it was read')
  assert.equal(rows[0].fares[0][2].source, 'https://obs.enr.gov.eg/booking', 'and the page it was read from')
  assert.equal(rows[0].fares[1][1], 50, 'the other class keeps the sample value')
  assert.equal(rows[0].dep, '2026-11-23T07:15:00.000+02:00', 'the sample keeps the times it recorded')
  assert.equal(rows[1].fares[0][1], 130, 'another train number is untouched')
  assert.deepEqual(accepted, ['965'])
  assert.deepEqual(rejected, [])
})

test('a price that cannot name its page or day leaves the sample fare in place', () => {
  for (const bad of [{ priceSourceUrl: '' }, { priceVerifiedAt: '' }, { priceSourceUrl: 'http://obs.enr.gov.eg/x' }, { priceSourceUrl: 'https://news.example.com/x' }, { priceVerifiedAt: '2026-12-10' }]) {
    const { dates, rejected } = mergeTrainSample(sample, [cloud(bad)], { today: TODAY })
    assert.equal(dates['2026-11-23']['CAIRO->ALEX'][0].fares[0][1], 120, JSON.stringify(bad))
    assert.deepEqual(rejected, ['965'])
  }
})

test('a row with no price is not a claim and changes nothing', () => {
  const { dates, accepted, rejected } = mergeTrainSample(sample, [cloud({ price: '' })], { today: TODAY })
  assert.equal(dates['2026-11-23']['CAIRO->ALEX'][0].fares[0][1], 120)
  assert.deepEqual(accepted, [])
  assert.deepEqual(rejected, [])
})

test('a class the sample never had is added with its own source, not merged into another', () => {
  const { dates } = mergeTrainSample(sample, [cloud({ trainClass: 'PRIMUM' })], { today: TODAY })
  const fares = dates['2026-11-23']['CAIRO->ALEX'][0].fares
  assert.equal(fares.length, 3)
  assert.equal(fares[2][0], 'PRIMUM')
  assert.equal(fares[2][1], '150')
})

test('only train rows are read at all', () => {
  assert.deepEqual(trainCloudRows([{ type: 'bus', no: '1', price: '5' }, { type: 'train', no: '2' }, { type: 'train' }]).map(r => r.no), ['2'])
})

test('the fare prints as a number when it is one, and as the printed text otherwise', () => {
  assert.equal(fareText('150'), '150')
  assert.equal(fareText(1200), '1,200')
  assert.equal(fareText('180-320'), '180-320')
  assert.equal(fareText(''), '')
})
