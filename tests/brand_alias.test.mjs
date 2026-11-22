import test from 'node:test'
import assert from 'node:assert/strict'
import { productSearchKeys, productSearchText } from '../src/utils/products.js'

test('Arabic spelling finds Latin-stored brand rows, as search alias only', () => {
  const keys = productSearchKeys({ name: 'Pure Yogurt', nameEn: 'Pure Yogurt', brand: 'Juhayna' })
  assert.ok(keys.includes(productSearchText('جهينة')))
  const coke = productSearchKeys({ name: 'Zero 2L', brand: 'Coca-Cola' })
  assert.ok(coke.includes(productSearchText('كوكاكولا')))
  const unknown = productSearchKeys({ name: 'X', brand: 'Some Unlisted Brand' })
  assert.ok(!unknown.includes(productSearchText('جهينة')))
})
