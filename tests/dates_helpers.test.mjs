import { test } from 'node:test'
import assert from 'node:assert/strict'
import { remainingAr } from '../src/utils/dateFormat.js'

test('remainingAr gives one countdown format with no leading zero hours', () => {
  assert.equal(remainingAr(39), 'متبقي 39 د')
  assert.equal(remainingAr(132), 'متبقي 2 س و 12 د')
  assert.equal(remainingAr(180), 'متبقي 3 س')
  assert.equal(remainingAr(-5), 'متبقي 0 د')
})
