// The live price card read 34.99 monthly beside 129 for three months: 3 x 34.99 is 104.97, so the longer plan was
// dearer than paying monthly three times, and nothing on the screen said so.
import test from 'node:test'
import assert from 'node:assert/strict'
import { priceSanityWarnings } from '../src/admin/priceSanity.js'

test('a three-month plan dearer than three monthly payments is named, with both numbers', () => {
  const out = priceSanityWarnings({ monthlyEgp: '34.99', quarterlyEgp: '129', yearlyEgp: '299.99' })
  assert.equal(out.length, 1)
  assert.match(out[0], /129\.00/)
  assert.match(out[0], /104\.97/)
  assert.match(out[0], /InstaPay/)
})

test('a genuine discount says nothing', () => {
  assert.deepEqual(priceSanityWarnings({ monthlyEgp: '34.99', quarterlyEgp: '99', yearlyEgp: '299.99' }), [])
})

test('PayPal is checked on its own numbers, not against the pound column', () => {
  const out = priceSanityWarnings({ monthlyUsd: '2', quarterlyUsd: '5', yearlyUsd: '10' })
  assert.deepEqual(out, [])
  const bad = priceSanityWarnings({ monthlyUsd: '2', quarterlyUsd: '9', yearlyUsd: '10' })
  assert.equal(bad.length, 1)
  assert.match(bad[0], /PayPal/)
  assert.match(bad[0], /6\.00/)
})

test('a yearly plan dearer than twelve months is named', () => {
  const out = priceSanityWarnings({ monthlyEgp: '34.99', yearlyEgp: '500' })
  assert.equal(out.length, 1)
  assert.match(out[0], /419\.88/)
})

test('empty or unreadable fields raise nothing', () => {
  assert.deepEqual(priceSanityWarnings({}), [])
  assert.deepEqual(priceSanityWarnings({ monthlyEgp: '', quarterlyEgp: 'abc' }), [])
  assert.deepEqual(priceSanityWarnings({ monthlyEgp: '0', quarterlyEgp: '129' }), [])
})
