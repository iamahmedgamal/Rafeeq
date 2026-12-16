// The picker offers the railway's own station list once it is in memory, so the resolver has to answer for those
// stations too. Without this a person could pick «شبرا الخيمه» and the board would return nothing at all, with no
// message saying why: fetchEnrDay starts from enrStationId and stops when it gets null.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ENR_STATIONS, allEnrStations, enrStationId, rememberOfficialStations } from '../src/data/enrStations.js'

test('a station outside the shipped 39 does not resolve before the official list arrives', () => {
  assert.equal(enrStationId('شبرا الخيمه'), null)
})

test('the official list makes its stations resolve, by Arabic and by English', () => {
  const added = rememberOfficialStations(new Map([
    ['606535383991189565', { ar: 'شبرا الخيمه', en: 'SHUBRA EL KHEIMA', code: '1001' }],
  ]))
  assert.ok(added > 0)
  assert.equal(enrStationId('شبرا الخيمه')?.id, '606535383991189565')
  assert.equal(enrStationId('SHUBRA EL KHEIMA')?.id, '606535383991189565')
})

test('the full list keeps the shipped stations and adds the official ones once each', () => {
  rememberOfficialStations(new Map([
    ['606535383991189565', { ar: 'شبرا الخيمه', en: 'SHUBRA EL KHEIMA', code: '1001' }],
    ['606535388084830304', { ar: 'محله روح', en: 'MAHALLET ROH', code: '1002' }],
  ]))
  const all = allEnrStations()
  const ids = all.map(station => station.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const shipped of ENR_STATIONS) assert.ok(ids.includes(shipped.id), shipped.ar)
  assert.ok(ids.includes('606535383991189565'))
  assert.ok(ids.includes('606535388084830304'))
})
