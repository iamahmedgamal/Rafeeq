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
  // all six were rewritten by the fee rebase; each must name where its fee appears (exact phrase per id)
  const WHERE = { 'death-cert': 'جوه الطلب', 'birth-cert': 'جوه الطلب', 'traffic-fines': 'جوه الطلب', 'marriage-doc': 'جوه الطلب', 'notary': 'في المكتب', 'car-poa': 'في المكتب' }
  for (const id of Object.keys(WHERE)) for (const f of by(id).fees) {
    const noDigit=(p,m)=>assert(typeof p==='string'&&p.trim()!==''&&!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(p),m+': fee price must be non-empty and carry no digit, got '+p)
    noDigit(f.price, id)
    assert.ok(f.price.includes(WHERE[id]), id + ': price must name ' + WHERE[id] + ', got ' + f.price)
  }
})

test('no bracketed row tag leaks into any BUILTIN online, steps or docs string', () => {
  const tag = /\[[A-Z]{2,5}-\d{1,3}\]/
  for (const s of BUILTIN) {
    for (const v of [s.online, ...(s.steps || []), ...(s.docs || [])]) {
      if (typeof v === 'string') assert.ok(!tag.test(v), s.id + ' leaks a row tag')
    }
  }
})
