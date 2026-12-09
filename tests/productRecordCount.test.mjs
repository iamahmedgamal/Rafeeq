import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { arCount, PRODUCT_RECORD_FORMS } from '../src/utils/arPlural.js'

// Ahmed, 9 Dec: «2 منتجات مسجّلة» reads wrong to an Egyptian ear. Arabic counted nouns: 1 and 2 have their own
// forms, 3-10 the plural, 11 and up the singular accusative.
test('the product record count follows the Arabic scale', () => {
  assert.equal(arCount(1, PRODUCT_RECORD_FORMS), 'منتج واحد مسجّل')
  assert.equal(arCount(2, PRODUCT_RECORD_FORMS), 'منتجان مسجّلان')
  assert.equal(arCount(3, PRODUCT_RECORD_FORMS), '3 منتجات مسجّلة')
  assert.equal(arCount(10, PRODUCT_RECORD_FORMS), '10 منتجات مسجّلة')
  assert.equal(arCount(11, PRODUCT_RECORD_FORMS), '11 منتجًا مسجّلًا')
  const src = readFileSync('src/components/ProductsDirectory.jsx', 'utf8')
  assert.ok(!/\+' منتجات مسجّلة'/.test(src), 'the glued plural is back')
  assert.match(src, /arCount\(group\.rows\.length,PRODUCT_RECORD_FORMS\)/, 'the row does not use the shared count helper')
})
