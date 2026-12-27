// 27 Dec 2026: a day that came back 25 origins short needs those origins, not another hour over 3,192 pairs.
// The filter is what makes the targeted pass targeted; a filter that quietly read everything would look like it
// worked and cost the same hour, so it is pinned here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { filterGoBusOrigins } from '../scripts/transport-fetch.mjs'

const stations = [
  { id: '1', nameAr: 'القاهرة', nameEn: 'Cairo', from: true, to: true },
  { id: '2', nameAr: 'الإسكندرية', nameEn: 'Alexandria', from: true, to: true },
  { id: '3', nameAr: 'الغردقة', nameEn: 'Hurghada', from: true, to: true },
]

test('no filter keeps the whole network, exactly as before', () => {
  assert.deepEqual(filterGoBusOrigins(stations, []), stations)
  assert.deepEqual(filterGoBusOrigins(stations, undefined), stations)
  assert.deepEqual(filterGoBusOrigins(stations, ['', '  ']), stations, 'blank entries are not a filter')
})

test('an origin is named by its Arabic name, its English name or its id', () => {
  assert.deepEqual(filterGoBusOrigins(stations, ['الغردقة']).map(s => s.id), ['3'])
  assert.deepEqual(filterGoBusOrigins(stations, ['Alexandria']).map(s => s.id), ['2'])
  assert.deepEqual(filterGoBusOrigins(stations, ['1', '3']).map(s => s.id), ['1', '3'])
})

test('a name that matches nothing reads nothing, never the whole network', () => {
  assert.deepEqual(filterGoBusOrigins(stations, ['الجيزة']), [], 'a typo must not become a full read')
})
