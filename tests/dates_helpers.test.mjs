import { test } from 'node:test'
import assert from 'node:assert/strict'
import { remainingAr } from '../src/utils/dateFormat.js'

test('remainingAr gives one countdown format with no leading zero hours', () => {
  assert.equal(remainingAr(39), 'فاضل 39 د')
  assert.equal(remainingAr(132), 'فاضل 2 س و12 د')
  assert.equal(remainingAr(180), 'فاضل 3 س')
  assert.equal(remainingAr(-5), 'فاضل 0 د')
})
