import test from 'node:test'
import assert from 'node:assert/strict'
import { fxAgeLabel, orderedRates } from '../src/utils/fxLabels.js'
const now = Date.UTC(2026, 10, 30, 12)
test('age label in plain Arabic', () => {
  assert.equal(fxAgeLabel(now - 30 * 60000, now), 'آخر تحديث من أقل من ساعتين')
  assert.equal(fxAgeLabel(now - 5 * 3600000, now), 'آخر تحديث من 5 ساعات')
  assert.equal(fxAgeLabel(now - 26 * 3600000, now), 'آخر تحديث من يوم واحد')
  assert.equal(fxAgeLabel(now - 4 * 86400000 - 1000, now), 'آخر تحديث من 4 أيام')
  assert.equal(fxAgeLabel(new Date(now - 2 * 86400000).toISOString(), now), 'آخر تحديث من يومين')
  assert.equal(fxAgeLabel('nope', now), '')
})
test('currency order', () => {
  assert.deepEqual(orderedRates({ GBP: 1, KWD: 2, USD: 3, XXX: 4, EUR: 5 }).map(r => r[0]), ['USD', 'EUR', 'KWD', 'GBP', 'XXX'])
})
