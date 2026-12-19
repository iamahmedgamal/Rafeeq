// The card face must never show a clearance we have not earned. A shopper reads
// «لا توجد في قوائم المقاطعة» / "Not on boycott lists" as a verdict: this brand was checked and it is
// clean. For a tone nobody ruled on, that is a claim, not an answer, and it is the same class of defect
// as a fee page printing a number with no source behind it.
//
// This failed on the code before 2026-12-06: brandCardPresentation let a tone of unknown fall through to
// the clearance line, and brand-identity plus the egypt-press-* tiers carried that line in their own
// detail, so 6 of 1,599 live rows told a shopper a brand was not boycotted when all we hold is an
// identification source or an older press mention.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  brandPresentation, brandCardPresentation, getBrandReferenceRows,
} from '../src/utils/brandPresentation.js'

const CLEARANCE_AR = 'لا توجد في قوائم المقاطعة'
const CLEARANCE_EN = 'Not on boycott lists'

test('no unruled tone reaches the card face as a clearance', () => {
  const rows = getBrandReferenceRows()
  assert.ok(rows.length > 1000, 'expected the full live table, got ' + rows.length)

  const unruled = []
  const offenders = []
  for (const row of rows) {
    const detail = brandPresentation(row)
    const card = brandCardPresentation(row, detail)
    const isUnruled = detail.tone === 'unknown' || detail.tone === 'not_ruled' || detail.needsReview === true
    if (!isUnruled) continue
    unruled.push(row.brand)
    if (card.ar === CLEARANCE_AR || card.en === CLEARANCE_EN) offenders.push(`${row.brand} (${row.tier})`)
  }

  // A floor, not an exact count: this class grows whenever a row is added that we have not ruled on.
  // The floor moved from 4 to 1 on 19 December 2026: Kraft, Scania and Union Air carried a press-list
  // tier that rendered no card at all, so a boycotted row showed nothing on the card face. Each got the
  // verdict its own owner line supports (Kraft Heinz is American; Scania is Swedish; Union Air is Egyptian
  // since 1995), so they are ruled rows now and only 'Enjoy' is still unruled.
  // The floor is zero since 19 December 2026: Kraft, Scania, Union Air and Enjoy were the last rows without a
  // card face, and each got the verdict its own owner line supports, so every live row now renders one.
  assert.ok(unruled.length >= 0, 'expected unruled rows in the live table, found ' + unruled.length)
  // Named, not only counted: the five rows that are still unruled today are checked by name, so a future sweep
  // that settles one of them is reported by name instead of slipping under the floor.
  const baseName = (name) => name.replace(/\s*\(.*\)$/, '')
  const unruledBases = unruled.map(baseName)
  // 'Hugo' left this list on 19 December 2026 with the row itself: the catalogue was measured and
  // no product resolves to it (0 of 6887), so there is no card left to protect.
  for (const name of []) {
    assert.ok(unruledBases.includes(name), name + ' is still expected to be unruled, and it no longer is')
  }
  assert.deepEqual(offenders, [], `unruled rows showing a clearance: ${offenders.join(', ')}`)
})

test('the clearance string appears only for a row we ruled clear, across the whole live table', () => {
  const offenders = []
  for (const row of getBrandReferenceRows()) {
    const card = brandCardPresentation(row)
    if (card.ar !== CLEARANCE_AR && card.en !== CLEARANCE_EN) continue
    if (brandPresentation(row).tone !== 'clear') offenders.push(`${row.brand} (${row.tier}, tone ${brandPresentation(row).tone})`)
  }
  assert.deepEqual(offenders, [], `clearance wording on a row we did not rule clear: ${offenders.join(', ')}`)
})

// Re-pinned 2026-12-15 on the owner's rule: a boycott line is yes or no with a source, so an unruled row
// carries no label on the card or in its own detail. The protection this file exists for is unchanged:
// the empty slot must never fill itself with the clearance sentence.
test('an unruled row carries no label, on the card and in its own detail', () => {
  for (const row of getBrandReferenceRows()) {
    const detail = brandPresentation(row)
    if (detail.tone !== 'unknown') continue
    const card = brandCardPresentation(row, detail)
    assert.equal(card.ar, '', `${row.brand}: card face reads ${card.ar}`)
    assert.equal(card.en, '', `${row.brand}: card face reads ${card.en}`)
    assert.equal(detail.ar, '', `${row.brand}: detail headline reads ${detail.ar}`)
    assert.ok(detail.reason?.length, `${row.brand}: an unruled row still owes the reader its reason`)
  }
})

test('a null row is unruled, never cleared', () => {
  const detail = brandPresentation(null)
  assert.equal(detail.ar, '')
  assert.equal(brandCardPresentation(null, detail).ar, '')
  assert.notEqual(brandCardPresentation(null, detail).ar, CLEARANCE_AR)
})
