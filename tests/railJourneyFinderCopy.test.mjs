import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/RailJourneyFinder.jsx', import.meta.url), 'utf8')

// The finder answers from a saved sample. Each of these lines is the reason a result cannot be mistaken for a
// live seat, a current price, or a complete station list, so they are asserted rather than left to review.
test('the finder says where its results come from, that times move, and where the one price is', () => {
  assert.ok(src.includes('النتائج من الدليل المحفوظ والمواعيد ممكن تتغير. السعر في كروت القراءة المسجلة تحت، ومفيش سعر تاني على الشاشة.'))
})

// This assertion used to require a per-result sample fare. That was the second price on the screen: the same
// train number printed one price here and another in the dated read below it. The fare is gone, so the test now
// holds the absence that keeps a single price source.
test('the finder prints no price of its own', () => {
  assert.equal(src.includes('عينة سعر يوم'), false)
  assert.equal(src.includes('startFrom'), false)
  // priceTravelDate is not a fare: it now names the day the times were read for. What must not return is a
  // price printed from it, which the two assertions above and below hold.
  assert.equal(src.includes('ج.م'), false)
})

test('the station list says it holds the recorded stations only', () => {
  assert.ok(src.includes('القايمة فيها المحطات اللي اتسجلت في العينة بس، مش كل محطات الشبكة.'))
})

test('booking goes to the official ENR portal, not a commercial site', () => {
  assert.ok(src.includes("const BOOKING_URL = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'"))
  assert.ok(!/12go|bookaway|omio|railway\.com/i.test(src))
})

test('the date field is ours, not a native date input', () => {
  assert.ok(src.includes("import DateInput from './ui/DateInput'"))
  assert.ok(src.includes('<DateInput'))
  assert.ok(!src.includes('type="date"'))
})

test('the component takes lang and routes its Arabic through trEn', () => {
  assert.ok(src.includes("export default function RailJourneyFinder({lang = 'ar'})"))
  assert.ok(src.includes('trEn('))
})
