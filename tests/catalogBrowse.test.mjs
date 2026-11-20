import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogSearchKey, hasCatalogCoordinates, mergeSchoolDirectory, schoolRegion, trainDeparturePeriod } from '../src/utils/catalogBrowse.js'

test('school directory preserves branches with the same name and merges data for the same branch', () => {
  const schools = mergeSchoolDirectory(
    [{ name: 'الأمل', area: 'القاهرة', phone: '12345' }, { name: 'الأمل', area: 'الجيزة' }],
    [{ id: 'a', name: 'الامل', area: 'القاهرة', phone: '', fees: '100' }]
  )
  assert.equal(schools.length, 2)
  assert.equal(schools[0].phone, '12345')
  assert.equal(schools[0].fees, '100')
  assert.equal(schoolRegion({ gov: 'الإسكندرية', name: 'مدرسة القاهرة' }), 'الإسكندرية')
})

test('catalog search recognizes Arabic spelling and digits, and GPS excludes missing positions', () => {
  assert.equal(catalogSearchKey('أُسوان ٢٣ ۱۹'), 'اسوان 23 19')
  assert.equal(hasCatalogCoordinates({ lat: '30.1', lng: 31 }), true)
  assert.equal(hasCatalogCoordinates({ lat: null, lng: '' }), false)
  assert.equal(hasCatalogCoordinates({ lat: 91, lng: 0 }), false)
})

test('train periods support 24-hour and Arabic 12-hour schedules and exclude unknown departures', () => {
  assert.equal(trainDeparturePeriod('12:00 م'), 'afternoon')
  assert.equal(trainDeparturePeriod('١٢:٠٠ ص'), 'dawn')
  assert.equal(trainDeparturePeriod('19:05'), 'night')
  assert.equal(trainDeparturePeriod('راجع الجدول'), null)
  assert.equal(trainDeparturePeriod('10:65'), null)
})
