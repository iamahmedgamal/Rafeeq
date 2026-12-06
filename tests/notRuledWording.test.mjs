import test from 'node:test'
import assert from 'node:assert/strict'
import { brandPresentation, brandCardPresentation } from '../src/utils/brandPresentation.js'

// A row whose tier the app cannot read is not a ruling. It must read as the ruled "not ruled" answer in
// Arabic, and it must never surface the old English «Needs review» on an Arabic screen.
test('a row with an unreadable tier prints the ruled Arabic sentence, never Needs review', () => {
  const row = { brand: 'استيفيا', tier: 'tier-that-does-not-exist', checkedAt: '2026-12-06' }
  const detail = brandPresentation(row)
  assert.equal(detail.ar, 'مش عارف')
  assert.equal(detail.en, 'Not ruled')
  assert.ok(detail.reason[0].includes('الشركة بتشتغل في مصر'), 'the ruled Arabic sentence is the reason')
  assert.ok(!JSON.stringify(detail).includes('Needs review'), 'no English review label anywhere')
  assert.equal(detail.needsReview, true)
  assert.equal(detail.tone, 'unknown')
  const card = brandCardPresentation(row)
  assert.equal(card.ar, 'مش عارف')
  assert.notEqual(card.tone, 'nonboycott')
})
