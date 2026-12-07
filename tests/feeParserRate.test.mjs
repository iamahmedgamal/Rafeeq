// A published rate is a figure, not a price. «10% من وعاء الضريبة» is not 10 جنيه, and «حتى 8 ملايين جنيه»
// is not 8. The rows that carry them are state current, so nothing on screen would mark the total unconfirmed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseFeeRange, formatFeeRange, feeEstimate, tripFeeTotals, isRateNotAmount } from '../src/utils/fees.js'
import { BUILTIN } from '../src/data/services.js'

const RATE = /[%٪]|(?:^|[\s\d،,.:(])(?:ألف|الف|آلاف|الاف|مليون|ملايين|مليار|مليارات)(?=$|[\s،,.:)])/
const feeNum = p => { const n = parseInt(String(p).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n }

test('a percentage or a thousands/millions quantity never becomes a total', () => {
  const rates = [
    '10% من وعاء الضريبة',
    '25% للسكني، 10% لغير السكني (+5% لو سددت تحت الحساب: 30% و15%)',
    'حتى 8 ملايين جنيه',
    '100 ألف جنيه إعفاء للسكن الخاص، 1200 جنيه لغير السكني',
    '٪15',
    'من 5 آلاف جنيه',
    '2 مليون جنيه',
  ]
  for (const price of rates) {
    assert.ok(isRateNotAmount(price), price)
    assert.equal(parseFeeRange(price), null, price)
  }
})

test('ordinary amounts still parse exactly as before', () => {
  assert.deepEqual(parseFeeRange('100-150'), { min: 100, max: 150 })
  assert.deepEqual(parseFeeRange('45 إلى 50'), { min: 45, max: 50 })
  assert.deepEqual(parseFeeRange('1,200'), { min: 1200, max: 1200 })
  assert.deepEqual(parseFeeRange('مجاناً'), { min: 0, max: 0 })
  assert.deepEqual(parseFeeRange('بدون رسوم'), { min: 0, max: 0 })
  assert.deepEqual(parseFeeRange('50 جنيه + 10 طوابع'), { min: 60, max: 60 })
  assert.deepEqual(parseFeeRange('31-100+'), { min: 31, max: 100, openEnded: true })
  assert.equal(formatFeeRange(parseFeeRange('بدون رسوم')), 'مجاناً')
})

test('a current row that states a rate has no estimate and no total', () => {
  const est = feeEstimate({ label: 'الضريبة السنوية على العقارات المبنية', price: '10% من وعاء الضريبة', state: 'current' }, [])
  assert.equal(est.base, null)
  assert.equal(est.total, null)
  // A rate among the missing papers cannot inflate the base either.
  const withDep = feeEstimate({ label: 'خدمة', price: '100', state: 'current' }, [{ label: 'ورقة', price: '10% من الوعاء', state: 'current' }])
  assert.deepEqual(withDep.extra, { min: 0, max: 0 })
  assert.deepEqual(withDep.total, { min: 100, max: 100 })
})

test('the trips total counts a rate as unspecified instead of adding it', () => {
  const { total, unknown } = tripFeeTotals([
    { label: 'رسم', price: '100', state: 'current' },
    { label: 'ضريبة عقارات', price: '10% من وعاء الضريبة', state: 'current' },
    { label: 'حافز', price: '25% للسكني', state: 'current' },
  ], feeNum)
  assert.equal(total, 100)
  assert.equal(unknown, 2)
})

test('no catalog row that states a rate can produce a number', () => {
  const bad = []
  for (const s of BUILTIN) for (const f of s.fees || []) {
    if (!RATE.test(String(f.price || ''))) continue
    if (parseFeeRange(f.price) !== null) bad.push(`${s.id}: parseFeeRange read "${f.price}"`)
    const { total } = tripFeeTotals([f], feeNum)
    if (total !== 0) bad.push(`${s.id}: trips total ${total} from "${f.price}"`)
    const est = feeEstimate(f, [])
    if (est.total) bad.push(`${s.id}: estimate ${JSON.stringify(est.total)} from "${f.price}"`)
  }
  assert.deepEqual(bad, [], `${bad.length} catalog rows still turn a stated rate into pounds`)
})
