// A travel day is described twice in the index, and the two descriptions drifted until one of them was read as the
// truth: on 20 December 2026 trains.sets[day] had no complete, no rows and no files, and carried a sha256 that matched
// no file on disk, so a reader of that copy reported a defect that did not exist (main, 20 Dec 2026). These tests hold
// the invariant that makes the repeat impossible: one record, both copies, every key, and a gate that names the field
// that differs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { DAY_KEYS, canonicalDayRecord, mergeDayCopies, syncDayCopies, compareDayCopies } from '../scripts/dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readIndex = file => JSON.parse(readFileSync(path.join(root, file), 'utf8'))

const driftedIndex = () => ({
  buses: {
    dates: ['2026-12-21'],
    total: 1412,
    sets: {
      '2026-12-21': {
        travelDate: '2026-12-21', fetchedAt: '2026-12-20', fetchedFrom: '2026-12-20', fetchedTo: '2026-12-20',
        readStartedAt: '2026-12-20T00:13:15.449Z', readFinishedAt: '2026-12-20T06:03:00.406Z',
        complete: true, total: 1412, origins: [{ origin: 'الجيزة', file: 'bus-1221-go-bus-02.json', rows: 46, operator: 'Go Bus' }],
      },
    },
  },
  trains: {
    sets: { '2026-12-21': { travelDate: '2026-12-21', fetchedAt: '2026-12-20', total: 19924, origins: [{ origin: 'القاهره', file: 'train-1221-11.json', rows: 683, sha256: 'stale' }] } },
  },
  meta: {
    sets: {
      busesByDate: { '2026-12-21': { travelDate: '2026-12-21', fetchedAt: '2026-12-20', fetchedFrom: '2026-12-20', fetchedTo: '2026-12-20', rows: 1412, complete: true, readStartedAt: '2026-12-20T00:13:15.449Z', readFinishedAt: '2026-12-20T06:03:00.406Z' } },
      trainsByDate: { '2026-12-21': { travelDate: '2026-12-21', fetchedAt: '2026-12-20', rows: 19924, complete: true, files: [{ name: 'train-1221-11.json', originAr: 'القاهره', origin: 'CAIRO', rows: 683, sha256: 'real' }] } },
    },
  },
})

test('a day record carries every key of its type, and rows and total are one number', () => {
  for (const type of ['bus', 'train']) {
    const record = canonicalDayRecord(type, '2026-12-21', {})
    assert.deepEqual(Object.keys(record), DAY_KEYS[type], `${type}: the key set is the type's key set`)
    assert.equal(record.rows, 0)
    assert.equal(record.total, 0)
    assert.equal(record.complete, false)
    assert.equal(record.travelDate, '2026-12-21')
  }
})

test('a record built from either name of the count carries both, with the same value', () => {
  assert.equal(canonicalDayRecord('bus', '2026-12-21', { total: 1412 }).rows, 1412)
  assert.equal(canonicalDayRecord('train', '2026-12-21', { rows: 9919 }).total, 9919)
})

test('the richer copy wins, and a fact only the other copy holds is not lost', () => {
  const merged = mergeDayCopies('train',
    { travelDate: '2026-12-21', total: 19924, origins: [{ origin: 'x' }] },
    { travelDate: '2026-12-21', rows: 19924, complete: true, files: [{ name: 'a.json' }] })
  assert.deepEqual(merged.files, [{ name: 'a.json' }], 'the copy that carries the list is the base')
  assert.equal(merged.complete, true)
})

test('syncing makes both copies of a day identical, for both types', () => {
  const index = syncDayCopies(driftedIndex())
  assert.deepEqual(compareDayCopies(index), [])
  for (const [type, side, dated] of [['bus', 'buses', 'busesByDate'], ['train', 'trains', 'trainsByDate']]) {
    for (const day of Object.keys(index[side].sets)) {
      assert.deepEqual(index[side].sets[day], index.meta.sets[dated][day], `${type} ${day}: the two copies are one record`)
      assert.deepEqual(Object.keys(index[side].sets[day]), DAY_KEYS[type])
    }
  }
})

test('the trains take their list from the dated copy, which is the one that holds the files and the real sha256', () => {
  const index = syncDayCopies(driftedIndex())
  const record = index.trains.sets['2026-12-21']
  assert.deepEqual(record.files, [{ name: 'train-1221-11.json', originAr: 'القاهره', origin: 'CAIRO', rows: 683, sha256: 'real' }])
  assert.equal(record.rows, 19924)
  assert.equal(record.complete, true)
  assert.equal('origins' in record, false, 'a train day has one list name, not two')
})

test('a day only one copy holds is created in the other, and the type total follows its days', () => {
  const index = syncDayCopies({
    buses: { dates: ['2026-12-21'], sets: { '2026-12-21': { travelDate: '2026-12-21', total: 100, complete: true, origins: [] } } },
    trains: {},
    meta: { sets: { busesByDate: { '2026-12-22': { travelDate: '2026-12-22', rows: 40, complete: false } } } },
  })
  assert.deepEqual(Object.keys(index.buses.sets).sort(), ['2026-12-21', '2026-12-22'])
  assert.deepEqual(Object.keys(index.meta.sets.busesByDate).sort(), ['2026-12-21', '2026-12-22'])
  assert.deepEqual(index.buses.dates, ['2026-12-21', '2026-12-22'], 'a day the index holds is a day a picker can select')
  assert.equal(index.buses.total, 140)
})

test('the gate names the field that differs, the key that is missing, and the day only one copy holds', () => {
  const index = driftedIndex()
  const problems = compareDayCopies(index)
  assert.ok(problems.some(p => p.includes('train 2026-12-21.complete') && p.includes('missing')), 'a missing key is named')
  assert.ok(problems.some(p => p.includes('train 2026-12-21.files')), 'a differing value is named by field')
  assert.ok(problems.some(p => p.includes('train 2026-12-21.origins') && p.includes('not a key')), 'a key of the wrong type is named')
  const orphan = compareDayCopies({ buses: { sets: { '2026-12-21': {} } }, trains: {}, meta: { sets: { busesByDate: {} } } })
  assert.ok(orphan.some(p => p.includes('only in buses.sets')))
})

test('the published indexes in this repository have identical copies for every day', () => {
  for (const file of ['public/data/transport-prices.index.json', 'src/data/transportPrices.index.json']) {
    const problems = compareDayCopies(readIndex(file))
    assert.deepEqual(problems, [], `${file}: ${problems.join(' | ')}`)
  }
})
