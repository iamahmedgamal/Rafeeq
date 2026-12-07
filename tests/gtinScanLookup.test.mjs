// A barcode scan must find every catalogued product.
//
// The scan key and the row id are the same zero-padded GTIN, but the lookup only says so
// implicitly: ProductsDirectory.jsx matches `r.gtin === exact || r.id === exact`. 129 seed
// rows carry a 13-digit gtin, so for those rows only the id half of that test can match.
// Delete the id half and scanning quietly stops finding them while the suite stays green.
// These tests use the real seed and the real normaliser, not a copy of either.
import assert from 'node:assert/strict'
import test from 'node:test'
import { codeFromScan, findProductsByScannedCode } from '../src/utils/products.js'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'

const rows = EGYPT_PRODUCTS_SEED.filter(row => row.gtin)
const scanKey = row => codeFromScan(String(row.gtin))
const lookup = findProductsByScannedCode

test('every catalogued barcode is found by the key the scanner produces', () => {
  assert.ok(rows.length > 300, 'expected the bundled seed to carry the catalogue')
  const unfindable = rows.filter(row => lookup(rows, scanKey(row)).length === 0)
  assert.deepEqual(unfindable.map(row => [row.gtin, row.name]), [], 'every seed row must be reachable by its scan key')
})

test('the scanner key equals the row id for every seed row that has one', () => {
  const mismatched = rows.filter(row => row.id && String(row.id) !== scanKey(row))
  assert.deepEqual(mismatched.map(row => [row.gtin, row.id, scanKey(row)]), [])
  const withoutId = rows.filter(row => !row.id)
  assert.deepEqual(withoutId.filter(row => String(row.gtin) !== scanKey(row)).map(row => row.gtin), [],
    'a row without an id must still match on gtin')
})

test('a 13-digit row is found through its id even though its gtin does not match the scan key', () => {
  const row = rows.find(candidate => String(candidate.gtin).length === 13 && candidate.id)
  assert.ok(row, 'the seed is expected to hold 13-digit rows, otherwise this guard is untested')
  const exact = scanKey(row)
  assert.notEqual(String(row.gtin), exact, 'a 13-digit gtin must not equal the padded scan key')
  assert.equal(row.id, exact, 'the id is the padded scan key')
  assert.equal(lookup([row], exact).length, 1, 'the row must be found with the id half of the lookup')
  assert.equal([row].filter(candidate => candidate.gtin === exact).length, 0,
    'and must not be found by the gtin half alone, which is why removing the id half breaks it')
})
