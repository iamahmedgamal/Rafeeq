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
    if (f.state === 'not_published') { assert.equal(f.price, '', id + ': a stated absence carries no price'); assert.ok((f.verdictText || '').trim() !== '', id + ': a stated absence says so in verdictText') } else assert(typeof f.price === 'string' && f.price.trim() !== '', id + ': fee price must be non-empty')
    // A row that publishes a figure names the page it came from and the kind of page it is; a row that
    // does not publish one names where the fee appears instead, and never carries a number.
    if (/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(f.price)) {
      assert.ok(/^https:\/\//.test(f.source || ''), id + ': a figure with a number carries an openable source, got ' + f.price)
      assert.ok(['official', 'news'].includes(f.sourceKind), id + ': a figure with a number says what kind of source it has')
      if (f.sourceKind === 'news') {
        assert.ok(['reported', 'unofficial'].includes(f.state), id + ': a news figure is labelled غير رسمي')
        assert.ok(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate || ''), id + ': a news figure carries its date')
      }
    } else {
      const words = (f.price || '') + ' ' + (f.verdictText || '')
      // Where the fee appears, in the words the record uses: the payment page says the delivery cost
      // shows while the order is being made, which is the same fact as «جوه الطلب».
      const ALT = { 'traffic-fines': ['جوه الطلب', 'أثناء إنشاء الطلب'], notary: ['في المكتب', 'مكتب التوثيق'], 'car-poa': ['في المكتب', 'مكتب التوثيق'] }
      const names = ALT[id] || [WHERE[id]]
      assert.ok(names.some(w => words.includes(w)), id + ': price must name where the fee appears, got ' + (f.price || f.verdictText))
    }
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
