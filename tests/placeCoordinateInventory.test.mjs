import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makePlaceCoordinateInventory, matchPlaceCoordinate, isBuildingCoordinate, buildingDirectionsUrl, withPlaceCoordinate, placeCoordinateLabel } from '../src/utils/placeCoordinateInventory.js'
import { nearestPlace, placeMapUrl } from '../src/utils/placeDiscovery.js'

const raw = JSON.parse(readFileSync(new URL('../src/data/rafeeqCoordinates.json', import.meta.url), 'utf8'))
const inventory = makePlaceCoordinateInventory(raw)

test('complete offline snapshot and original held claims are present', () => {
  const count = {}
  for (const row of inventory.entries) {
    count[row.precision] = (count[row.precision] || 0) + 1
    assert.equal(isBuildingCoordinate(row), ['exact', 'community'].includes(row.precision))
    assert.equal(Boolean(buildingDirectionsUrl(row)), ['exact', 'community'].includes(row.precision))
    if (row.precision === 'none') { assert.equal(row.lat, null); assert.equal(row.lng, null) }
  }
  assert.deepEqual(count, { exact: 1031, community: 894, area: 4209, governorate: 274, none: 301 })
  assert.equal(raw.filter(row => row[3] === 'none' && row[9]?.[0] === 'exact' && row[9][3] === 'derived').length, 105)
  assert.equal(raw.filter(row => row[3] === 'none' && row[9]?.[0] === 'community').length, 6)
  const community = inventory.entries.find(row => row.precision === 'community')
  assert.match(placeCoordinateLabel(community, 'en'), /not an official source/)
  assert.equal(isBuildingCoordinate({ ...community, precision: 'exact' }), false)
  assert.equal(inventory.entries.filter(row => row.sourceKind === 'school_official').length, 2)
})

test('different branches are not conflated and approximate results never get a map or a proximity rank', () => {
  const data = makePlaceCoordinateInventory([
    ['مدرسة', 'school', 'الجيزة', 'exact', 29, 31, 'school_official', 'https://example.org/school', ''],
    ['مدرسة', 'school', 'القاهرة', 'area', 30, 31, 'derived', 'https://example.org/geocoder', ''],
    ['مكتب', 'office', 'القاهرة', 'exact', 30, 31, 'official', 'https://example.org/one', ''],
    ['مكتب', 'office', 'القاهرة', 'area', 30, 32, 'derived', 'https://example.org/two', ''],
  ])
  assert.equal(matchPlaceCoordinate(data, { name: 'مكتب', gov: 'القاهرة' }, 'office'), null)
  assert.equal(matchPlaceCoordinate(data, { name: 'مدرسة', gov: 'المنيا' }, 'school'), null)
  assert.equal(matchPlaceCoordinate(data, { name: 'مدرسة', gov: 'الجيزة', coordinateConflict: true }, 'school'), null)
  assert.equal(matchPlaceCoordinate(data, { name: 'مدرسة', gov: 'الجيزة', placeTextSource: {fields: ['lat']} }, 'school'), null)
  const input = { name: 'مدرسة', area: 'القاهرة', lat: 30, lng: 31, coordinatesVerified: true }
  const area = withPlaceCoordinate(input, matchPlaceCoordinate(data, input, 'school'))
  const exact = withPlaceCoordinate({ name: 'مدرسة', gov: 'الجيزة' }, data.entries[0])
  assert.equal(area.lat, null)
  assert.equal(placeMapUrl(area), null)
  assert.equal(nearestPlace([area, exact], 30, 31).p, exact)
  assert.match(placeCoordinateLabel(area.coordinateEntry, 'en'), /not the building/)
  assert.match(placeMapUrl(exact), /destination=29,31/)
  assert.equal(buildingDirectionsUrl({ ...data.entries[0], sourceKind: 'derived' }), null)
})
