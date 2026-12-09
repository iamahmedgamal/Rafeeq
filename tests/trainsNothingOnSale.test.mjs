// The day board says «مفيش رحلات معروضة للبيع دلوقتي» once, and drops the same label from every card, only when the
// booking answer was read and carried no train at all. Two other states empty the list without meaning that:
// a filter that matched nothing (the day still sells trains), and a booking answer we never read (every row is
// unbooked because nothing was read). Both would make the screen state a fact it does not have.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dayHasNothingOnSale } from '../src/utils/enrDay.js'

const day = [{ no: '15' }, { no: '2023' }]
const src = readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')

test('the whole day is called unsold only when the read answer carried no train', () => {
  // `empty` is the railway answering «none on sale for this route and day» — the case the sentence exists for.
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: 'empty', soldCount: 0 }), true)
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: 'ok', soldCount: 0 }), true)
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: 'ok', soldCount: 12 }), false)
})

test('a filter that matched nothing never says the day sells nothing', () => {
  // The trains are on sale; the filter is what emptied the list. The sentence would be a wrong fact.
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 1, bookingState: 'ok', soldCount: 12 }), false)
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 2, bookingState: 'ok', soldCount: 0 }), false)
})

test('a booking answer we never read never says the day sells nothing', () => {
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: 'error', soldCount: 0 }), false)
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: 'unlinked', soldCount: 0 }), false)
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: 'invalid', soldCount: 0 }), false)
  assert.equal(dayHasNothingOnSale({ dayRows: day, filtersOn: 0, bookingState: '', soldCount: 0 }), false)
  assert.equal(dayHasNothingOnSale({ dayRows: null, filtersOn: 0, bookingState: 'ok', soldCount: 0 }), false)
})

test('the sentence and the card label both hang on that one decision', () => {
  assert.match(src, /const nothingOnSale = dayHasNothingOnSale\(\{ dayRows, filtersOn, bookingState: result\?\.state, soldCount \}\)/, 'the board decides once')
  assert.match(src, /\{nothingOnSale && <p data-testid="enr-day-none-on-sale"/, 'the sentence is said only on that decision')
  assert.match(src, /nothingOnSale \? '' : trEn\('مش معروض للبيع دلوقتي'/, 'the card label is dropped only on that decision')
})
