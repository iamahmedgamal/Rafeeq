import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { brandPresentation, brandCardPresentation } from '../src/utils/brandPresentation.js'

// The not-ruled tier exists before any row carries it, so the card path is proven
// on the tier itself rather than on a corpus that may not ship for days.
const row = { brand: 'Tim Hortons', tier: 'not-ruled', checkedAt: '2026-12-05' }

test('the not-ruled tier is defined in the app vocabulary as an unknown-class tier', () => {
  const vocab = BOYCOTT_TIERS['not-ruled']
  assert.ok(vocab, 'the tier must be in the shipped vocabulary')
  assert.equal(vocab.kind, 'unknown')
  assert.equal(vocab.ar, 'مش عارف')
  assert.equal(vocab.en, 'Not ruled')
})

test('a row on an unknown-class tier reads «مش عارف» and asks for review', () => {
  const detail = brandPresentation(row)
  assert.equal(detail.ar, 'مش عارف')
  assert.equal(detail.en, 'Not ruled')
  assert.equal(detail.tone, 'unknown')
  assert.equal(detail.needsReview, true)
  assert.equal(detail.reason[0], 'الشركة بتشتغل في مصر ومفيش دليل كافي لتصنيفها، وده مش حكم بعدم المقاطعة.')
  assert.equal(detail.reason[1], 'Not ruled: the brand trades in Egypt and the evidence does not settle a classification, and this is not a clearance.')
  const card = brandCardPresentation(row)
  assert.equal(card.ar, 'مش عارف')
  assert.equal(card.tone, 'unknown')
  assert.equal(card.needsReview, true)
})

// No row is not a no-boycott verdict either. Latent today, because the screen only
// renders rows that survived the filter, but a filter change must not turn it into one.
test('a null row reads as unruled on the card face, not as a no-boycott verdict', () => {
  const card = brandCardPresentation(null)
  assert.equal(card.ar, 'مش عارف')
  assert.equal(card.tone, 'unknown')
  assert.equal(card.needsReview, true)
  assert.equal(card.reason[0], 'الشركة بتشتغل في مصر ومفيش دليل كافي لتصنيفها، وده مش حكم بعدم المقاطعة.')
})

// The guard itself, not just the happy path: needsReview is what stops the card face
// from turning an unruled brand into the no-boycott sentence.
test('without needsReview the same row would read as a no-boycott verdict', () => {
  const detail = brandPresentation(row)
  const withoutReview = { ...detail, needsReview: false }
  const card = brandCardPresentation(row, withoutReview)
  assert.equal(card.ar, 'لا توجد في قوائم المقاطعة')
  assert.notEqual(card.ar, 'مش عارف')
})
