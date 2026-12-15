// A row that carries a verdict but no tier is unfinished, not cleared. The cleared wording is the one a
// shopper reads as "not boycotted", so an untiered row must never borrow it, on the card face or in detail.
import test from 'node:test'
import assert from 'node:assert/strict'
import { brandPresentation, brandCardPresentation } from '../src/utils/brandPresentation.js'

const untiered = { brand: 'Test Brand', company: 'Test Co', checkedAt: '2026-12-05', note: 'has a verdict, no tier' }
const cleared = { brand: 'Juhayna', company: 'Juhayna Food Industries (Egypt)', tier: 'egypt-local-verified', checkedAt: '2026-12-05' }
const boycotted = { brand: 'Intel', company: 'Intel Corporation (US)', tier: 'bds-priority', checkedAt: '2026-12-05' }

test('an untiered row says it needs review, not that it is off the lists', () => {
  const detail = brandPresentation(untiered)
  assert.equal(detail.ar, '', 'an unruled status prints no label')
  assert.equal(detail.en, '', 'an unruled status prints no label')
  assert.notEqual(detail.tone, 'clear')
  assert.ok(detail.reason[0].includes('مش حكم بعدم المقاطعة'))
  const card = brandCardPresentation(untiered)
  assert.equal(card.ar, '')
  assert.notEqual(card.ar, 'لا توجد في قوائم المقاطعة')
  assert.notEqual(card.en, 'Not on boycott lists')
})

test('a tier the app does not know is treated the same way', () => {
  const detail = brandPresentation({ ...untiered, tier: 'some-tier-from-a-newer-build' })
  assert.equal(detail.ar, '', 'an unruled status prints no label')
  assert.equal(detail.en, '', 'an unruled status prints no label')
})

test('known tiers still render their own verdict', () => {
  assert.equal(brandCardPresentation(boycotted).ar, 'مقاطعة')
  assert.equal(brandCardPresentation(cleared).ar, 'مش مقاطعة')
  // Moved from «لا توجد في قوائم المقاطعة» on the null-branch ruling: no row is not a no-boycott
  // verdict, so a null reads as unruled rather than telling a shopper the brand is fine to buy.
  assert.equal(brandPresentation(null).ar, '')
})
