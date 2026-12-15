import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { brandPresentation, brandCardPresentation } from '../src/utils/brandPresentation.js'

// The not-ruled tier exists before any row carries it, so the card path is proven
// on the tier itself rather than on a corpus that may not ship for days.
const row = { brand: 'Tim Hortons', tier: 'not-ruled', checkedAt: '2026-12-05' }
const vocab = BOYCOTT_TIERS['not-ruled']

test('the not-ruled tier is defined in the app vocabulary as an unknown-class tier', () => {
  assert.ok(vocab, 'the tier must be in the shipped vocabulary')
  assert.equal(vocab.kind, 'unknown')
  assert.ok(vocab.ar, 'the tier carries its own Arabic')
  assert.ok(vocab.en, 'the tier carries its own English')
})

test('a row on an unknown-class tier carries no label and asks for review', () => {
  const detail = brandPresentation(row)
  assert.equal(detail.ar, '', 'an unruled status prints no label')
  assert.equal(detail.en, '', 'an unruled status prints no label')
  assert.equal(detail.tone, 'unknown')
  assert.equal(detail.needsReview, true)
  assert.equal(detail.reason[0], vocab.ar, 'the tier sentence is the detail')
  assert.equal(detail.reason[1], vocab.en, 'the tier sentence is the detail')
  const card = brandCardPresentation(row)
  assert.equal(card.ar, '')
  assert.equal(card.tone, 'unknown')
  assert.equal(card.needsReview, true)
  assert.notEqual(card.ar, 'لا توجد في قوائم المقاطعة')
})

// No row is not a no-boycott verdict either. Latent today, because the screen only
// renders rows that survived the filter, but a filter change must not turn it into one.
test('a null row reads as unruled on the card face, not as a no-boycott verdict', () => {
  const card = brandCardPresentation(null)
  assert.equal(card.ar, '')
  assert.equal(card.tone, 'unknown')
  assert.equal(card.needsReview, true)
  assert.ok(card.reason[0].length > 0)
})

// The guard itself, not just the happy path: needsReview is what stops the card face
// from turning an unruled brand into the no-boycott sentence.
// Re-pinned 2026-12-06 on the owner's ruling. This assertion used to require that a row without
// needsReview fell through to «لا توجد في قوائم المقاطعة», which pinned the defect: that string is a
// clearance in plain Arabic and a shopper reads it as "fine to buy". An unknown tone is unruled on
// every surface now, whatever needsReview says.
test('an unknown tone is unruled even without needsReview', () => {
  const detail = brandPresentation(row)
  const withoutReview = { ...detail, needsReview: false }
  const card = brandCardPresentation(row, withoutReview)
  assert.equal(card.ar, '')
  assert.notEqual(card.ar, 'لا توجد في قوائم المقاطعة')
})
