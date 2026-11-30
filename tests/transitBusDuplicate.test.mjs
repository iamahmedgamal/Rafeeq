import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'

test('bus number 1122: the unsourced duplicate route is hidden, the official one is not', () => {
  const a = PUBLIC_BUSES.find(b => b.id === 'pubbus_061'), b = PUBLIC_BUSES.find(x => x.id === 'pubbus_077')
  assert.ok(a && !a.hidden)
  assert.ok(b && b.hidden === true)
  assert.ok(a.route.includes('التجمع الثالث') && b.route.includes('المظلات'))
})
