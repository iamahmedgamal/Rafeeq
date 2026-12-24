import test from 'node:test'
import assert from 'node:assert/strict'
import { OFFICES_DIRECTORY } from '../src/data/officesDirectory.js'
import { CANONICAL_GOVERNORATES, ABROAD, governorateOf, buildGovernorateResolver } from '../src/data/officesGovernorate.js'

// The source's group column is not a governorate column. These tests hold the resolution to the two things that
// matter: every row gets a governorate from the 27, or nothing at all, and the keys that are not places are decided
// by a rule rather than by a lookalike.

test('the canonical list is the 27 governorates', () => {
  assert.equal(CANONICAL_GOVERNORATES.length, 27)
  for (const gov of CANONICAL_GOVERNORATES) assert.ok(typeof gov === 'string' && gov.length > 2)
})

test('every row carries a governorate from the 27, «خارج مصر», or nothing', () => {
  const seen = new Set()
  for (const row of OFFICES_DIRECTORY) {
    const gov = row.governorate
    if (gov === null || gov === undefined) continue
    seen.add(gov)
    assert.ok(CANONICAL_GOVERNORATES.includes(gov) || gov === ABROAD, `${row.id} got ${gov}`)
  }
  assert.ok(seen.size >= 27)
})

test('the source group is kept as it was published', () => {
  const row = OFFICES_DIRECTORY.find(r => r.group === 'بور سعيد')
  assert.ok(row, 'the «بور سعيد» spelling is still in the source')
  assert.equal(row.governorate, 'بورسعيد')
})

test('a spelling or a word order is not a different governorate', () => {
  assert.equal(governorateOf({ group: 'القاهره', address: '' }), 'القاهرة')
  assert.equal(governorateOf({ group: 'الجيزه', address: '' }), 'الجيزة')
  assert.equal(governorateOf({ group: 'سيناء الجنوبيه', address: '' }), 'جنوب سيناء')
  assert.equal(governorateOf({ group: 'سيناء الشماليه', address: '' }), 'شمال سيناء')
  assert.equal(governorateOf({ group: 'اسيوط', address: '' }), 'أسيوط')
})

test('a tax district that names its governorate is that governorate, not a place called «الشرقية أول»', () => {
  assert.equal(governorateOf({ group: 'منطقة ضرائب الشرقية أول', address: 'حى الزهور- ابو حماد' }), 'الشرقية')
  assert.equal(governorateOf({ group: 'منطقة ضرائب القاهرة ثالث', address: '11 ش المبتديان - السيدة زينب' }), 'القاهرة')
  assert.equal(governorateOf({ group: 'منطقة ضرائب المنياأول', address: 'شارع البركة' }), 'المنيا')
})

test('an electricity company is never a governorate, and its rows are decided by the address', () => {
  const rows = [
    { id: 'a', group: 'شركة القناة لتوزيع الكهرباء', address: 'الزقازيق- ميدان الزراعة - بجوار موقف الاتوبيس' },
    { id: 'b', group: 'شركة القناة لتوزيع الكهرباء', address: 'الغردقة شارع المصالح' },
    { id: 'c', group: 'شركة جنوب القاهرة لتوزيع الكهرباء', address: 'الحصرى خلف البنك الاهلى' }
  ]
  const of = buildGovernorateResolver(rows)
  assert.equal(of(rows[0]), 'الشرقية')
  assert.equal(of(rows[1]), 'البحر الأحمر')
  // «الحصرى خلف البنك الاهلى» names no place by itself; in the full bundle it is decided by rule 3, because the
  // same address sits on another row filed under الجيزة. Alone, it stays null rather than being guessed.
  assert.equal(of(rows[2]), null)
})

test('an office abroad is «خارج مصر», not an Egyptian governorate', () => {
  assert.equal(governorateOf({ group: 'الكويت', address: 'منطقة السلام القطعة رقم 5' }), ABROAD)
  assert.equal(governorateOf({ group: 'جدة', address: 'القنصلية العامة المصرية بجدة' }), ABROAD)
})

test('an address that names no place stays null instead of becoming a guess', () => {
  assert.equal(governorateOf({ group: 'شركة القناة لتوزيع الكهرباء', address: 'مركز حى السابع - خلف حى الياسمين' }), null)
  assert.equal(governorateOf({ group: '', address: 'مدينه السلام – خلف مستشفى السلام – اول طريق بلبيس' }), null)
})

test('a street named after a governorate is not that governorate', () => {
  assert.notEqual(governorateOf({ group: 'شركة الإسكندرية لتوزيع الكهرباء', address: 'ش أبيدوس من شارع القاهرة أرض فضالى' }), 'القاهرة')
})

test('the same address on another row that already carries a governorate decides the row', () => {
  const rows = [
    { id: 'x', group: 'الإسكندرية', address: 'ك 21 داخل المحافظة' },
    { id: 'y', group: 'شركة الإسكندرية لتوزيع الكهرباء', address: 'ك 21 داخل المحافظة' }
  ]
  const of = buildGovernorateResolver(rows)
  assert.equal(of(rows[1]), 'الإسكندرية')
})

test('the bundle resolves every row it can and leaves the rest null', () => {
  const unresolved = OFFICES_DIRECTORY.filter(row => !row.governorate)
  assert.equal(unresolved.length, 10)
  for (const row of unresolved) assert.ok(row.address || row.name)
})
