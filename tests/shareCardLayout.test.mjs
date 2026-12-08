import test from 'node:test'
import assert from 'node:assert/strict'
import { planInfoCard } from '../src/utils/shareCards.js'

// A two-line title grew the title block but not the card, so the last footnote ran under the CTA strip; a short card
// reserved 240px for a footer it did not have, leaving a dead band above the strip.
const strip = plan => ({ top: plan.stripTop, bottom: plan.stripTop + 100 })
const lastText = plan => plan.footnoteTop + (plan.footnoteTop > plan.afterTruncated ? 0 : 0) + 24

test('a two-line title and footnotes never run into the CTA strip', () => {
  const plan = planInfoCard({ titleLines: 2, subtitle: true, rowHeights: [96, 96, 96, 96, 96, 96], truncated: true, footnoteCount: 2 })
  const footnotesBottom = plan.footnoteTop + 2 * 34
  assert.ok(footnotesBottom < plan.stripTop, `footnotes end at ${footnotesBottom}, strip starts at ${plan.stripTop}`)
  assert.ok(plan.stripTop - footnotesBottom >= 40, 'the strip keeps its gap')
})

test('a short card leaves no dead band above the strip', () => {
  const plan = planInfoCard({ titleLines: 1, rowHeights: [96], footnoteCount: 0 })
  const gap = plan.stripTop - plan.afterRows
  assert.ok(gap <= 80, `gap above the strip is ${gap}px`)
  assert.ok(gap > 0, 'the strip still clears the content')
})

test('the card grows with its content instead of overlapping', () => {
  const small = planInfoCard({ titleLines: 1, rowHeights: [96], footnoteCount: 1 })
  const big = planInfoCard({ titleLines: 2, rowHeights: [96, 96, 96], footnoteCount: 1 })
  assert.ok(big.height > small.height)
  assert.equal(small.height, small.stripTop + 140)
  assert.equal(big.height, big.stripTop + 140)
})
