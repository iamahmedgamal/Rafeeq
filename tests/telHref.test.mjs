import test from 'node:test'
import assert from 'node:assert/strict'
import { telHref } from '../src/utils/telHref.js'

test('a stored placeholder is not a dial target', () => {
  for (const v of ['-', '—', '', null, undefined, 'غير متوفر', 'لا يوجد', '19723 - 19724']) {
    assert.equal(telHref(v), '', `expected no dial target for ${JSON.stringify(v)}`)
  }
})

test('a real number keeps its digits and drops formatting', () => {
  assert.equal(telHref('+20223643988'), 'tel:+20223643988')
  assert.equal(telHref(' 022 3643 988 '), 'tel:0223643988')
  assert.equal(telHref('(02) 2575-3555'), 'tel:0225753555')
  assert.equal(telHref('123'), 'tel:123')
})
