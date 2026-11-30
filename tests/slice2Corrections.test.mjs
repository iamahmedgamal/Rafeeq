import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

const by = id => BUILTIN.find(s => s.id === id)

test('slice 2: car-poa has the car sale POA only; traffic-fines has no SPRT-02 clause; travel-declaration-family is untouched', () => {
  assert.ok(by('car-poa').online.includes('تحرير توكيل بيع مركبة'))
  assert.ok(!by('car-poa').online.includes('إدارة مركبة'))
  assert.ok(!by('traffic-fines').online.includes('سداد مخالفات رخص القيادة واستخراج شهادة براءة الذمة'))
  assert.ok(by('traffic-fines').online.includes('استعلام عن مخالفات رخصة قيادة'))
  assert.ok(!/حسب الخدمة على البوابة الرسمية/.test(by('travel-declaration-family').online))
})

test('slice 2: delivery wording only where the row channel says delivery; fees stay unconfirmed', () => {
  assert.ok(by('death-cert').online.includes('والتوصيل إلى العنوان'))
  assert.ok(by('birth-cert').online.includes('شهادة الميلاد: أونلاين والتوصيل إلى العنوان'))
  assert.ok(by('birth-cert').online.includes('لأول مرة: أونلاين'))
  assert.ok(!by('birth-cert').online.includes('لأول مرة: أونلاين والتوصيل'))
  assert.ok(by('car-license-renewal').online.includes('2030'))
  for (const id of ['death-cert', 'birth-cert', 'traffic-fines', 'marriage-doc', 'notary', 'car-poa']) for (const f of by(id).fees) assert.equal(f.price, 'غير مؤكد')
})
