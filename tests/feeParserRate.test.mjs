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

test('a piastre, per-unit or per-period figure yields no total, and a plain amount still does', () => {
  // The electricity case: a piastre rate per kilowatt-hour whose string also carries the tier boundary, so the
  // old parse invented a range in pounds (51 إلى 78) out of a rate that has one value.
  const rates = [
    '78 قرشًا للك.و.س للجزء من 51 إلى 100 (100 ك.و.س = 73 جنيهًا قبل الرسوم)',
    '68 قرشًا للك.و.س (50 ك.و.س = 34 جنيهًا قبل الرسوم)',
    '2.74 جنيه/ك.و.س (274 قرشًا)',
    '1.40 جنيه للمتر (10 أمتار = 14 جنيهًا قيمة المياه)',
    '1 قرش لكل متر مكعب',
    '275 جنيهًا للأسطوانة',
    '24 جنيهًا للتر',
    '1 جنيه في الشهر',
    'اشتراك شهري 15 جنيهًا',
    '3 EGP(annually)',
    '10 جنيهات عند استهلاك صفر، وبعد كده 5 جنيهات من متر واحد حتى 10 أمتار',
  ]
  for (const price of rates) {
    assert.equal(parseFeeRange(price), null, 'a rate was read as an amount: ' + price)
    assert.ok(isRateNotAmount(price), price)
  }
  // Genuine amounts must survive: no unit word, no period word, still a total.
  assert.deepEqual(parseFeeRange('24 جنيهًا'), { min: 24, max: 24 })
  assert.deepEqual(parseFeeRange('2700 جنيه (كان 2300)'), { min: 2700, max: 2700 })
  assert.deepEqual(parseFeeRange('47 جنيهًا'), { min: 47, max: 47 })
  assert.deepEqual(parseFeeRange('100-150'), { min: 100, max: 150 })
  assert.deepEqual(parseFeeRange('مجاناً'), { min: 0, max: 0 })
  assert.deepEqual(parseFeeRange('بدون رسوم'), { min: 0, max: 0 })
})

test('the catalog rows that carry a unit or a period no longer produce a total', () => {
  const feeNum = p => { const n = parseInt(String(p).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n }
  const bad = []
  for (const s of BUILTIN) for (const f of s.fees || []) {
    const price = String(f.price || '')
    if (!isRateNotAmount(price)) continue
    if (parseFeeRange(price) !== null) bad.push(`${s.id}: parsed "${price}"`)
    const { total } = tripFeeTotals([f], feeNum)
    if (total !== 0) bad.push(`${s.id}: trips total ${total} from "${price}"`)
  }
  assert.deepEqual(bad, [], `${bad.length} rate rows still produce a total`)
})

test('the unit in the label makes the row a rate, not an amount',()=>{
  // A fuel row states its unit in the label and leaves the price bare: «بنزين 95 (لتر)» / «24 جنيهًا».
  assert.equal(parseFeeRange('24 جنيهًا','بنزين 95 (لتر)'),null,'a litre price still parsed as an amount')
  assert.equal(parseFeeRange('13 جنيهًا','غاز تموين السيارات (المتر المكعب)'),null,'a cubic metre price still parsed as an amount')
  assert.equal(parseFeeRange('275 جنيهًا للأسطوانة','أنبوبة البوتاجاز 12.5 كجم'),null)
  // A label with no unit word must not stop a real amount from totalling.
  assert.deepEqual(parseFeeRange('100 جنيه','رسم استخراج (مرة واحدة)'),{min:100,max:100})
  // Neither must a descriptive label that merely mentions a measurement.
  assert.deepEqual(parseFeeRange('225 جنيهًا','رخصة ملاكي بنزين 1000 سم³ أو أقل، شاملة التأمين الإجباري لعام واحد'),{min:225,max:225})
  assert.deepEqual(parseFeeRange('300 جنيه','ترخيص التشغيل لكل حظيرة سنويًا حتى 300 م² (ويضاف 20 قرشًا لكل متر فوق الـ300)'),{min:300,max:300})
  assert.deepEqual(parseFeeRange('1000 جنيه','ترخيص التشغيل لمركز تجميع ألبان حتى 10 آلاف طن سنويًا'),{min:1000,max:1000})
  assert.deepEqual(parseFeeRange('600 جنيه','صورة طبق الأصل للعقد وشهادة التأسيس'),{min:600,max:600})
  assert.deepEqual(parseFeeRange('50 جنيه + 10 طوابع','رسم استخراج'),{min:60,max:60})
  // The trip total counts a labelled rate as unspecified instead of adding it.
  const t=tripFeeTotals([{label:'بنزين 95 (لتر)',price:'24 جنيهًا',state:'current'},{label:'رسم استخراج',price:'100 جنيه',state:'current'}],p=>parseInt(String(p).replace(/[^\d]/g,''),10))
  assert.equal(t.total,100,'the trip total added a litre price')
  assert.equal(t.unknown,1,'the litre price was not counted as unspecified')
})
