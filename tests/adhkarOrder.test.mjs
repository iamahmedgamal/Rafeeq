import test from 'node:test'
import assert from 'node:assert/strict'
import { ADHKAR_DAY_ORDER, orderAdhkarSections } from '../src/utils/adhkarOrder.js'
import { ADHKAR_CATS } from '../src/data/worship.js'

// The order is the order of the day, not a ranking of rewards. These tests pin both halves: the list the
// tab draws from, and the one move the render is allowed to make (the set that is due, to the front).

test('the catalogue is stored in the order of the day', () => {
  assert.deepEqual(ADHKAR_CATS, ADHKAR_DAY_ORDER, 'the shipped sections are not in the day order the tab promises')
})

test('the due set comes first and the rest keep the day order', () => {
  const evening = orderAdhkarSections(ADHKAR_CATS, 'أذكار المساء')
  assert.equal(evening[0], 'أذكار المساء')
  assert.deepEqual(evening.slice(1), ADHKAR_DAY_ORDER.filter(c => c !== 'أذكار المساء'))
  const morning = orderAdhkarSections(ADHKAR_CATS, 'أذكار الصباح')
  assert.equal(morning[0], 'أذكار الصباح')
  assert.deepEqual(morning.slice(1), ADHKAR_DAY_ORDER.filter(c => c !== 'أذكار الصباح'))
})

test('the row only trades the two clock sets, so it does not reshuffle during the day', () => {
  const morning = orderAdhkarSections(ADHKAR_CATS, 'أذكار الصباح')
  const evening = orderAdhkarSections(ADHKAR_CATS, 'أذكار المساء')
  assert.deepEqual(morning.slice(2), evening.slice(2), 'everything after the two clock sets must stay put')
  assert.equal(evening[1], 'أذكار الصباح', 'the other clock set follows the due one')
})

test('nothing is dropped or duplicated by the move', () => {
  const out = orderAdhkarSections(ADHKAR_CATS, 'أذكار المساء')
  assert.equal(out.length, ADHKAR_CATS.length)
  assert.deepEqual([...out].sort(), [...ADHKAR_CATS].sort())
})

test('a set the app did not compute as due leaves the row in day order', () => {
  assert.deepEqual(orderAdhkarSections(ADHKAR_CATS, null), ADHKAR_DAY_ORDER)
  assert.deepEqual(orderAdhkarSections(ADHKAR_CATS, undefined), ADHKAR_DAY_ORDER)
  assert.deepEqual(orderAdhkarSections(ADHKAR_CATS, 'أذكار غير موجودة'), ADHKAR_DAY_ORDER)
  assert.deepEqual(orderAdhkarSections(ADHKAR_CATS, ''), ADHKAR_DAY_ORDER)
})

test('a set added from the admin panel sits after the known ones in the order it arrived', () => {
  const withCustom = [...ADHKAR_CATS, 'أذكار المشي', 'أذكار أخرى']
  const out = orderAdhkarSections(withCustom, null)
  assert.deepEqual(out.slice(-2), ['أذكار المشي', 'أذكار أخرى'])
  assert.deepEqual(out.slice(0, ADHKAR_DAY_ORDER.length), ADHKAR_DAY_ORDER)
})

test('a bad input does not throw and does not invent sections', () => {
  assert.deepEqual(orderAdhkarSections(null, 'أذكار الصباح'), [])
  assert.deepEqual(orderAdhkarSections([null, '', 7, 'أذكار الصباح'], null), ['أذكار الصباح'])
})
