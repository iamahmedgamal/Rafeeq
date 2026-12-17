import test from 'node:test'
import assert from 'node:assert/strict'
import { BRAND_NON_TOKENS } from '../src/data/brandNonTokens.js'
import { findBrandReference, nonBrandToken, isNonBrandToken } from '../src/utils/brandPresentation.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'

// The list exists so the gap count stops treating «Egypt», «Healthy» or a barcode as a brand waiting
// for a verdict. It must never hide a real brand: the day a row answers one of these tokens, the token
// belongs to that row and comes off the list.
test('every non-brand token is still unanswered by the reference', () => {
  for (const entry of BRAND_NON_TOKENS) {
    assert.ok(entry.token.trim(), 'a token is blank')
    assert.ok(['not-a-brand', 'fragment'].includes(entry.kind), entry.token)
    assert.equal(findBrandReference(entry.token), null, `${entry.token} now answers a row — take it off the list`)
  }
})

test('the list carries one entry per folded token', () => {
  const keys = BRAND_NON_TOKENS.map((entry) => canonicalBrandKey(entry.token))
  assert.equal(new Set(keys).size, keys.length, 'two entries fold to the same key')
})

test('the matching helpers read the list without changing matching', () => {
  assert.equal(isNonBrandToken('Egypt'), true)
  assert.equal(isNonBrandToken('egypt'), true, 'the fold is the one the app uses')
  assert.equal(nonBrandToken('TM').kind, 'fragment')
  assert.equal(isNonBrandToken('Pepsi'), false)
  assert.equal(nonBrandToken(''), null)
})
