import test from 'node:test'
import assert from 'node:assert/strict'
import { arCount } from '../src/utils/arPlural.js'
import { countForms } from '../src/utils/arabicCount.js'
const fees = countForms({ one: 'مشوار واحد رسومه مش معلنة', two: 'مشوارين رسومهم مش معلنة', few: 'مشاوير رسومها مش معلنة', many: 'مشوار رسومها مش معلنة' })
const required = countForms({ one: 'مشوار واحد', two: 'مشوارين', few: 'مشاوير', many: 'مشوار' })
test('trip fee counts use Arabic singular, dual, few and many forms', () => {
  assert.equal(arCount(1, fees), 'مشوار واحد رسومه مش معلنة')
  assert.equal(arCount(2, fees), 'مشوارين رسومهم مش معلنة')
  assert.equal(arCount(3, fees), '3 مشاوير رسومها مش معلنة')
  assert.equal(arCount(11, fees), '11 مشوار رسومها مش معلنة')
})
test('required-in trip count agrees with the trip count, not required paper', () => {
  assert.equal(`مطلوبة في ${arCount(1, required)}`, 'مطلوبة في مشوار واحد')
  assert.equal(`مطلوبة في ${arCount(2, required)}`, 'مطلوبة في مشوارين')
  assert.equal(`مطلوبة في ${arCount(3, required)}`, 'مطلوبة في 3 مشاوير')
  assert.equal(`مطلوبة في ${arCount(11, required)}`, 'مطلوبة في 11 مشوار')
})
