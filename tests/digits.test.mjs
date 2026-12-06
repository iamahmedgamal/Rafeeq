import test from 'node:test'
import assert from 'node:assert/strict'
import { latinDigits } from '../src/utils/digits.js'

test('a hand-typed time shows Latin digits', () => {
  assert.equal(latinDigits('السبت إلى الخميس ٩ ص - ٥ م'), 'السبت إلى الخميس 9 ص - 5 م')
  assert.equal(latinDigits('۹ ص'), '9 ص')
  assert.equal(latinDigits('السبت إلى الخميس 9 ص - 3 م'), 'السبت إلى الخميس 9 ص - 3 م')
  assert.equal(latinDigits(undefined), '')
})
