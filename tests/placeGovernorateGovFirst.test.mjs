import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { getGovernorate, placeGovernorate, chipForGovernorate } from '../src/utils/placeStatus.js'

// The chip a row lands under used to be read off its name alone, so a row whose name carries no governorate sat in
// أخرى while the row itself said which governorate it belongs to (498 of the 605 rows carry gov, from the
// nosi.gov.eg insurance list and the traffic.moi.gov.eg unit map). The row's own field is read first now, and the
// name is the fallback for rows that have no gov.

test('the row own governorate wins over its name', () => {
  assert.equal(placeGovernorate({ gov: 'المنوفية', name: 'مركز خدمات المستثمرين' }), 'الدلتا والقناة')
  assert.equal(placeGovernorate({ gov: 'الجيزة', name: 'سجل مدني الإسماعيلية 3 (الشيخ زايد)' }), 'الجيزة و6 أكتوبر')
  assert.equal(placeGovernorate({ gov: 'القاهرة', name: 'وسط القاهره - قطاع حكومي' }), 'القاهرة')
})

test('a row with no gov is classified from its name', () => {
  assert.equal(placeGovernorate({ name: 'سجل مدني الإسماعيلية 3 (الشيخ زايد)' }), 'الدلتا والقناة')
  assert.equal(placeGovernorate({ name: 'مرور المقطم' }), 'القاهرة')
  assert.equal(placeGovernorate({}), 'أخرى')
})

test('a governorate with no chip stays in أخرى and no seventh chip is invented', () => {
  for (const gov of ['البحر الأحمر', 'جنوب سيناء', 'شمال سيناء', 'مطروح', 'الوادي الجديد']) {
    assert.equal(chipForGovernorate(gov), 'أخرى', gov)
  }
  assert.equal(placeGovernorate({ gov: 'البحر الأحمر', name: 'سجل مدني الغردقة' }), 'أخرى')
  assert.equal(chipForGovernorate(''), '')
})

// Every row that carries a chip sits near that chip. The centre list holds a few city centres per chip, including
// the far-flung ones a governorate really does contain: إدفو in أسوان, وادي النطرون in البحيرة, الباويطي in
// الواحات البحرية (الجيزة), قطور in الغربية. There is no exception list: a row with a chip that is more than 60 km
// from every centre of that chip fails, whether the fault is its gov or its coordinates.
const CENTRES = {
  'القاهرة': [[30.044, 31.236], [30.06, 31.33], [30.09, 31.32], [30.02, 31.47], [29.85, 31.33], [30.13, 31.31], [30.22, 31.47], [30.06, 31.25]],
  'الجيزة و6 أكتوبر': [[30.013, 31.211], [29.928, 30.919], [30.02, 30.98], [29.976, 31.168], [29.95, 31.05], [30.038, 31.211], [28.3496939, 28.8631303]],
  'الإسكندرية': [[31.20, 29.92], [31.28, 30.02], [31.19, 29.90], [31.22, 29.95], [30.92, 29.55]],
  'الدلتا والقناة': [[31.04, 31.38], [30.79, 31.00], [30.59, 31.50], [30.46, 31.18], [30.55, 30.99], [31.03, 30.47], [31.11, 30.94], [30.60, 32.27], [31.26, 32.30], [29.97, 32.55], [31.42, 31.81], [30.42, 31.56], [30.4698437, 30.2743484], [30.9689378, 30.9573531]],
  'الصعيد': [[27.18, 31.18], [26.56, 31.69], [28.11, 30.75], [24.09, 32.90], [26.16, 32.72], [29.07, 31.10], [29.31, 30.84], [25.69, 32.64], [24.9791623, 32.875801]],
}
const rad = x => x * Math.PI / 180
const km = (a, b, c, d) => { const x = rad(c - a), y = rad(d - b), h = Math.sin(x / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(y / 2) ** 2; return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) }
const distanceToChip = (p, chip) => Math.min(...(CENTRES[chip] || [[0, 0]]).map(([la, ln]) => km(p.lat, p.lng, la, ln)))

test('a row with a chip sits near that chip, with no exceptions', () => {
  const seen = new Map()
  for (const list of Object.values(PLACES_BY_SERVICE)) for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p)
  const far = []
  for (const p of seen.values()) {
    const chip = placeGovernorate(p)
    if (chip === 'أخرى') continue
    if (distanceToChip(p, chip) > 60) far.push(p.id + ' ' + p.name + ' ' + chip)
  }
  assert.deepEqual(far, [], 'a row with a chip is more than 60 km from every centre of that chip')
})

test('every row whose gov maps to a chip gets that chip', () => {
  const seen = new Map()
  for (const list of Object.values(PLACES_BY_SERVICE)) for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p)
  const wrong = [...seen.values()].filter(p => chipForGovernorate(p.gov) && chipForGovernorate(p.gov) !== 'أخرى' && placeGovernorate(p) !== chipForGovernorate(p.gov))
  assert.deepEqual(wrong.map(p => p.id), [], 'a row with a mapped gov is not filed under a different chip')
  assert.ok(getGovernorate('مرور المقطم') === 'القاهرة', 'the name-only classifier still answers')
})

test('the Red Sea towns the insurance list filed under الأقصر are not in الصعيد', () => {
  const seen = new Map()
  for (const list of Object.values(PLACES_BY_SERVICE)) for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p)
  const redSea = [...seen.values()].filter(p => /الغردقة|سفاجة|القصير|راس غارب|البحر الاحمر|البحر الأحمر/.test(p.name))
  assert.ok(redSea.length >= 6, 'the Red Sea rows are still in the catalogue')
  for (const p of redSea) assert.notEqual(placeGovernorate(p), 'الصعيد', p.name)
})
