import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { brandPresentation, brandCardPresentation } from '../src/utils/brandPresentation.js'

// Ahmed's owner rulings (4 December 2026): brands he ruled boycotted by name, or through a named owner,
// where no official-grade evidence row exists. The tier records the basis as his ruling, and the card
// must render exactly like any evidence-based boycott row.
const SYNTHETIC = { brand: 'Owner Ruling Test', tier: 'owner-ruling', checkedAt: '2026-12-04' }

test('owner-ruling is a boycott tier', () => {
  assert.equal(BOYCOTT_TIERS['owner-ruling']?.kind, 'boycott')
})

test('owner-ruling renders exactly like an evidence-based boycott row', () => {
  const presentation = brandPresentation(SYNTHETIC)
  const card = brandCardPresentation(SYNTHETIC)
  assert.equal(presentation.tone, 'boycott')
  assert.equal(presentation.ar, 'مقاطعة')
  assert.equal(presentation.en, 'Boycott')
  assert.equal(card.tone, presentation.tone)
  assert.equal(card.ar, presentation.ar)
  assert.equal(card.en, presentation.en)
  const reason = presentation.reason.join(' ')
  assert.match(reason, /التصنيف المعتمد/)
  assert.doesNotMatch(reason, /حكم المالك|أحمد|Ahmed|owner ruling/i)
})

test('every owner-ruling row records the ruling as its basis', () => {
  const rows = BOYCOTT_BRAND_REFERENCE.filter((r) => r.tier === 'owner-ruling')
  assert.ok(rows.length >= 51, `expected at least 51 owner-ruling rows, found ${rows.length}`)
  // Owner rulings can land on more than one day: the 4 December batch, then Tim Hortons on 5 December 2026.
  // The invariant is that each row carries its own ruling date, not that every row shares one date.
  for (const row of rows) {
    assert.equal(row.tierSource, 'transcript', row.brand)
    const ruling = row.note.match(/Owner ruling (\d{2})\/(\d{2})\/(\d{4})/, row.brand)
    assert.ok(ruling, `${row.brand}: note does not name the ruling date`)
    assert.equal(row.checkedAt, `${ruling[3]}-${ruling[2]}-${ruling[1]}`, row.brand)
  }
})

test('brands ruled boycotted by name or through their owner render as boycott', () => {
  for (const brand of ['Danone', 'Evian', 'IKEA', 'H&M', 'Adidas', 'Hugo Boss', 'Temu', 'Tissot', 'Omega', 'Kinder Bueno', 'Sunlight', 'Nescafe Gold']) {
    const row = BOYCOTT_BRAND_REFERENCE.find((r) => r.brand === brand)
    assert.ok(row, `missing row ${brand}`)
    // Re-pinned 05/12/2026 (owner ruling): the corpus carries a few of these on stronger sourced
    // boycott tiers (Sunlight on its registered Israeli subsidiary, for one). What must hold is
    // that the brand renders as boycotted, so the assertion is on the verdict kind, not the label.
    assert.equal(BOYCOTT_TIERS[row.tier].kind, 'boycott', brand)
    assert.equal(brandPresentation(row).tone, 'boycott', brand)
  }
})

test('every row uses a declared tier', () => {
  const unknown = BOYCOTT_BRAND_REFERENCE.filter((r) => !BOYCOTT_TIERS[r.tier]).map((r) => `${r.brand}:${r.tier}`)
  assert.deepEqual(unknown, [])
})

test('brands with no source stay out of the reference', () => {
  for (const brand of ['Migros', 'Monini']) {
    assert.equal(BOYCOTT_BRAND_REFERENCE.some((r) => r.brand === brand), false, brand)
  }
})
