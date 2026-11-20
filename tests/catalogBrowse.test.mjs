import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogSearchKey, hasCatalogCoordinates, mergeSchoolDirectory, schoolRegion, trainDeparturePeriod, trainLeg } from '../src/utils/catalogBrowse.js'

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

test('rail filters follow the direction of the train and only use a recorded boarding time', () => {
  const train={stops:['رمسيس','بنها','طنطا'],dep:'08:00 ص',arr:'09:00 ص'}
  assert.equal(trainLeg(train,'طنطا','بنها'),null)
  assert.equal(trainLeg(train,'بنها','طنطا').dep,'')
  const sourced={...train,scheduleSource:'https://example.test/timetable',scheduleVerifiedAt:'2026-01-01',
    stopTimes:[{station:'رمسيس',departure:'10:10'},{station:'بنها',departure:'10:37'},{station:'طنطا',arrival:'11:09'}]}
  assert.equal(trainLeg(sourced,'بنها','طنطا').dep,'10:37')
  assert.equal(trainLeg(sourced,'الكل','الكل').dep,'10:10')
  assert.equal(trainLeg(sourced,'بنها','طنطا').arr,'11:09')
})
