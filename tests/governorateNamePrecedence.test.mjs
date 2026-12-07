import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { getGovernorate } from '../src/utils/placeStatus.js'

// The office list groups rows under governorate chips, and the chip a row lands in is read off its name. A name
// can carry a parenthetical, and the bracket is a disambiguator, not the identity. «سجل مدني الإسماعيلية 3
// (الشيخ زايد)» is the third Ismailia registry, in حي الشيخ زايد inside الإسماعيلية; reading «زايد» out of the
// bracket first put it under الجيزة و6 أكتوبر, a governorate it has nothing to do with. The name before the
// bracket decides; the bracket is read only when the name itself names no governorate.

const ISMAILIA_ROW = 'سجل مدني الإسماعيلية 3 (الشيخ زايد)'

test('the name before the bracket decides which chip a row lands under', () => {
  assert.equal(getGovernorate(ISMAILIA_ROW), 'الدلتا والقناة')
  assert.notEqual(getGovernorate(ISMAILIA_ROW), 'الجيزة و6 أكتوبر')
})

test('the row this came from sits under the Delta chip on the id-card screen', () => {
  const list = PLACES_BY_SERVICE['id-card'] || []
  const row = list.find(p => p.name === ISMAILIA_ROW)
  assert.ok(row, 'the office is still in the id-card list')
  assert.equal(getGovernorate(row.name), 'الدلتا والقناة')
  assert.equal(list.filter(p => getGovernorate(p.name) === 'الجيزة و6 أكتوبر' && p.name.includes('الإسماعيلية')).length, 0, 'no Ismailia row is grouped under Giza')
})

test('a bracket that names the governorate still counts when the name itself says nothing', () => {
  assert.equal(getGovernorate('السجل المدني المركز الرئيسي (طنطا - الاستاد)'), 'الدلتا والقناة')
  assert.equal(getGovernorate('سجل مدني قسم الزهور (بورسعيد)'), 'الدلتا والقناة')
  assert.equal(getGovernorate('السجل المدني: حي السفارات (مدينة نصر)'), 'القاهرة')
  assert.equal(getGovernorate('سجل مدني جرين بلازا المميز (الإسكندرية)'), 'الإسكندرية')
  assert.equal(getGovernorate('سجل مدني مول العرب النموذجي (6 أكتوبر)'), 'الجيزة و6 أكتوبر')
})

test('القناطر is القليوبية, and قنا is only الصعيد when it is not the start of القناطر', () => {
  assert.equal(getGovernorate('وحدة مرور شبين القناطر'), 'الدلتا والقناة')
  assert.equal(getGovernorate('وحده مرور القناطر الخيريه'), 'الدلتا والقناة')
  assert.equal(getGovernorate('سجل مدني شبين القناطر (القليوبية)'), 'الدلتا والقناة')
  assert.equal(getGovernorate('السجل المدني بقنا'), 'الصعيد')
  assert.equal(getGovernorate('الشهر العقاري بأسيوط'), 'الصعيد')
  assert.equal(getGovernorate('إدارة مرور المنصورة'), 'الدلتا والقناة')
})

test('the classifier still answers the four cases it was written for', () => {
  assert.equal(getGovernorate('شهر عقاري مول العرب (6 أكتوبر)'), 'الجيزة و6 أكتوبر')
  assert.equal(getGovernorate('مرور المقطم'), 'القاهرة')
  assert.equal(getGovernorate('سجل مدني محرم بك (أمبروزو)'), 'الإسكندرية')
  assert.equal(getGovernorate('إدارة مرور المنصورة'), 'الدلتا والقناة')
  assert.equal(getGovernorate('مفيش ولا اسم'), 'أخرى')
})
