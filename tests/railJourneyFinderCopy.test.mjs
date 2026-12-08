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

// The finder used to carry its own from/to pickers and its own day field. The tab now has one search box, so the
// finder must not grow a second route surface back: the day field it reads is the shared one, and that field is
// the app's own month grid rather than a typed field or a native input that follows the phone's locale.
test('the finder keeps no route or day field of its own, and the shared box uses the app date picker', () => {
  const search = readFileSync(new URL('../src/components/TrainsSearch.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes("import DateInput from './ui/DateInput'"), 'the finder does not own a date field')
  assert.ok(!src.includes('<DateInput'), 'no date field on the finder')
  assert.ok(!src.includes('type="date"'))
  assert.ok(!src.includes('StationPicker'), 'no from/to pickers on the finder')
  assert.ok(search.includes("import DatePicker from './ui/DatePicker'"), 'the one search box uses the app date picker')
  assert.ok(!search.includes("import DateInput from './ui/DateInput'"), 'the typed date field is gone from the box')
  assert.ok(!/type="text"[^>]*inputMode="numeric"/.test(search), 'the day is not typed on a keypad')
  assert.ok(search.includes('<DatePicker'), 'the box draws the month grid')
  assert.ok(!search.includes('type="date"'))
})

test('the component takes lang and routes its Arabic through trEn', () => {
  assert.ok(src.includes("export default function RailJourneyFinder({lang = 'ar', from = '', to = '', date = '', searchTick = 0})"))
  assert.ok(src.includes('trEn('))
})
