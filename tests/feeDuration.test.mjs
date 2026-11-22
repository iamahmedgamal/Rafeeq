import test from 'node:test'
import assert from 'node:assert/strict'
import { dynamicDuration } from '../src/utils/feeDuration.js'
test('unknown fee, known explicit duration keeps the duration', () => {
  assert.equal(dynamicDuration('رسوم (الصفحة مش بتذكر مبلغ)', 'unconfirmed', true, '3 أيام عمل'), '3 أيام عمل')
})
test('unknown fee, unknown duration stays unknown, never the fee note', () => {
  assert.equal(dynamicDuration('رسوم (الصفحة مش بتذكر مبلغ)', 'unconfirmed', true, 'غير مؤكد'), 'غير مؤكد')
})
test('known fee with legacy parenthetical keeps showing it', () => {
  assert.equal(dynamicDuration('عاجل (يوم)', undefined, false, 'x'), 'يوم')
})
test('legacy unconfirmed parenthetical is tagged as old source', () => {
  assert.equal(dynamicDuration('عاجل (يوم)', undefined, true, 'x'), 'يوم (من مصدر قديم)')
})
test('no parenthetical falls back to explicit duration', () => {
  assert.equal(dynamicDuration('رسوم', 'checked', false, '5 أيام'), '5 أيام')
})
