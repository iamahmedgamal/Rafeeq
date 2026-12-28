import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeWebSet } from '../scripts/transport-fetch.mjs'

// 28 Dec 2026: a Horus publish through mergeWebSet replaced meta.sets.busesByDate[day] wholesale and the day's record
// went from 99 origins to none. The app reads buses.sets and kept working, but every reader of this map lost the day's
// stations - and the loss was invisible until someone compared the two objects.
const day = '2026-12-28'
const origins = [
  { origin: 'الجيزة', file: 'bus-1228-go-bus-01.json', rows: 3, operator: 'Go Bus', sha256: 'a'.repeat(64) },
  { origin: 'رمسيس', file: 'bus-1228-go-bus-02.json', rows: 2, operator: 'Go Bus', sha256: 'b'.repeat(64) }
]

const baseIndex = () => ({
  meta: { sets: { busesByDate: { [day]: { travelDate: day, rows: 5, total: 5, origins, assembledAt: '2026-12-28T08:21:41.276Z' } } } },
  buses: { dates: [day], total: 5, sets: { [day]: { travelDate: day, total: 5, origins, assembledAt: '2026-12-28T08:21:41.276Z', complete: false } } }
})

test('a second writer keeps the stations and the row count on the per-date record', () => {
  const index = baseIndex()
  const horus = [{ origin: 'الجيزة', file: 'bus-1228-horus-01.json', rows: 4, operator: 'Horus', sha256: 'c'.repeat(64) }]
  mergeWebSet(index, 'bus', day, [...origins, ...horus], '2026-12-28T11:45:00.000Z', { replaceOperator: 'Horus' })
  const entry = index.meta.sets.busesByDate[day]
  assert.equal(entry.origins.length, 3, 'the record lost the stations a reader of this map depends on')
  assert.equal(entry.total, 9, 'the row count is restated from the set, not dropped')
  assert.equal(entry.assembledAt, '2026-12-28T08:21:41.276Z', 'the assembly moment survives a later write')
  assert.equal(index.buses.sets[day].origins.length, 3, 'the set itself still carries the stations the app reads')
})

test('a day written for the first time still gets both fields', () => {
  const index = { meta: { sets: { busesByDate: {} } }, buses: { dates: [], total: 0, sets: {} } }
  mergeWebSet(index, 'bus', day, origins, '2026-12-28T11:45:00.000Z')
  assert.equal(index.meta.sets.busesByDate[day].origins.length, 2)
  assert.equal(index.meta.sets.busesByDate[day].total, 5)
})

test('the assembly moment survives a later write to the same day', () => {
  // 28 Dec 2026: a Horus publish rebuilt the set without assembledAt, and the day lost the moment it was put together.
  const index = baseIndex()
  const horus = [{ origin: 'الجيزة', file: 'bus-1228-horus-01.json', rows: 4, operator: 'Horus', sha256: 'c'.repeat(64) }]
  mergeWebSet(index, 'bus', day, [...origins, ...horus], '2026-12-28T11:45:00.000Z', { replaceOperator: 'Horus' })
  assert.equal(index.buses.sets[day].assembledAt, '2026-12-28T08:21:41.276Z', 'the set lost its assembly moment')
  assert.equal(index.meta.sets.busesByDate[day].assembledAt, '2026-12-28T08:21:41.276Z')
  assert.equal(index.buses.sets[day].total, 9, 'and the row count still adds up')
})
