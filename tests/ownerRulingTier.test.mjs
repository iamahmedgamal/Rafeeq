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

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

test('every owner-ruling row records the ruling as its basis', () => {
  const rows = BOYCOTT_BRAND_REFERENCE.filter((r) => r.tier === 'owner-ruling')
  assert.ok(rows.length >= 51, `expected at least 51 owner-ruling rows, found ${rows.length}`)
  // Owner rulings can land on more than one day: the 4 December batch, then Tim Hortons on 5 December 2026.
  // The invariant is that each row carries its own ruling date, not that every row shares one date.
  for (const row of rows) {
    assert.equal(row.tierSource, 'transcript', row.brand)
    // The note spells the day in words (a day a person reads), so the month comes back by name and the machine
    // checkedAt is rebuilt from it: the row still carries its own ruling date, and it still matches checkedAt.
    const ruling = row.note.match(/Owner ruling (\d{1,2}) ([A-Z][a-z]+) (\d{4})/, row.brand)
    assert.ok(ruling, `${row.brand}: note does not name the ruling date`)
    const month = MONTHS.indexOf(ruling[2]) + 1
    assert.ok(month > 0, `${row.brand}: note names an unknown month`)
    assert.equal(row.checkedAt, `${ruling[3]}-${String(month).padStart(2, '0')}-${ruling[1].padStart(2, '0')}`, row.brand)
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

// Migros and Monini used to be listed here by name. The commit that added this test (b1c5c0eb, 5 December
// 2026) removed them with one condition: «they stay out of the data until a source is found». The BX541
// batch found sources for both — Monini's own 100-years page plus two press pieces, Migros' own product page
// plus NZZ and Horizont on its own brands — so the condition is met and the names no longer belong here.
// The rule itself (a row with no page has to say why in a dated note, or it stays out) is enforced in
// tests/brand_reference.test.mjs, which is where it belongs: it holds every row, not two remembered names.
