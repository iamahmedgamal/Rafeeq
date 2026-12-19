// A flavour is not a brand.
//
// The products directory infers a brand from the first word of a product name when the catalogue row
// carries no brand field. On 19 December 2026 that rule put a drink called «Mango juice» under the
// Mango brand row, «apple vinegar» under the Apple row and «orange» under Orange Egypt, and the card
// then showed those brands' verdicts for a bottle of juice. These tests pin the barrier: the words
// that name a flavour or a type never name a brand, while the brand rows themselves are untouched.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blockedBrandToken, BLOCKED_BRAND_TOKENS } from '../src/utils/brandNameGuard.js'

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('a flavour or a type never names a brand', () => {
  for (const token of ['Mango', 'مانجو', 'Strawberry', 'Apple', 'orange', 'cocktail', 'لبن', 'cheese', 'juice', 'milk', 'chocolate', 'vanilla']) {
    assert.equal(blockedBrandToken(token), true, token)
  }
})

test('the guard is a closed list, not a mood', () => {
  assert.ok(BLOCKED_BRAND_TOKENS.size > 60)
  for (const token of ['Almarai', 'Juhayna', 'Domty', 'Lamar', 'Koki', 'Halwani']) {
    assert.equal(blockedBrandToken(token), false, token)
  }
  assert.equal(blockedBrandToken(''), true, 'an empty token has nothing to match on')
})

test('the products directory asks the guard before it infers a brand from a name', () => {
  const source = read('src/components/ProductsDirectory.jsx')
  assert.match(source, /import \{ blockedBrandToken \} from '\.\.\/utils\/brandNameGuard'/)
  const infer = source.slice(source.indexOf('const inferBrandFromName'))
  assert.match(infer.slice(0, 400), /blockedBrandToken\(first\)/)
  assert.match(source, /find\(x => !blockedBrandToken\(x\) && findBrandReference\(x\)\)/)
})
