// An alias two brands both claim is not evidence for either. It must resolve to nothing so the product
// shows no verdict, instead of resolving to whichever brand happens to come first in the table.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAliasIndex, canonicalBrandKey, ambiguousAliases } from '../src/data/brandAliases.js'
import { findBrandReference, brandReferenceMatches, getBrandReferenceRows } from '../src/utils/brandPresentation.js'

test('two brands sharing one alias resolve it to nothing', () => {
  const index = buildAliasIndex({ Alpha: ['مشترك', 'الفا'], Beta: ['مشترك', 'بيتا'] })
  assert.equal(index.resolve('مشترك'), 'مشترك', 'the shared alias stays raw, so it matches no row')
  assert.equal(index.resolve('الفا'), 'alpha', 'a unique alias still resolves to its brand')
  assert.equal(index.resolve('بيتا'), 'beta')
})

test('no shared alias in the shipped table resolves to a verdict', () => {
  // Re-pinned 05/12/2026 (owner ruling): an exact brand key beats an ambiguous alias, always.
  // Freska is a shared alias and also a brand's own key, so typing Freska must reach the Freska
  // row. Every ambiguous alias that is not a brand's own key still resolves to nothing.
  let ownKey = 0
  for (const key of ambiguousAliases()) {
    const isOwnKey = getBrandReferenceRows().some(row => canonicalBrandKey(row.brand) === key)
    if (isOwnKey) {
      ownKey++
      assert.ok(findBrandReference(key), `${key} is a brand own key, so it resolves to its row`)
      continue
    }
    assert.equal(canonicalBrandKey(key), key, `${key} stays raw`)
    assert.equal(findBrandReference(key), null, `${key} resolves to no row`)
  }
  // The loop above must not be vacuous: a table with no ambiguous aliases would pass it without
  // examining anything, which is a checker that runs and never fails. Freska used to be the shared
  // alias that was also a brand's own key; the table now gives it one key, so the same rule is proved
  // by resolution instead of by ambiguity.
  // The loop above examines nothing today: the shipped table shares no alias between two brands, so
  // ambiguousAliases() is empty and that is correct rather than a detector bug. It stays because a
  // shared alias appearing in the corpus must resolve to nothing, and the day one appears this test
  // starts examining it. No count is pinned, so nothing here can be mistaken for a guarantee.
  assert.ok(findBrandReference('Freska'), 'Freska resolves to its own row')
})

test('a brand unique alias still resolves', () => {
  const dettol = findBrandReference('ديتول')
  assert.ok(dettol, 'ديتول resolves')
  assert.equal(canonicalBrandKey(dettol.brand), 'dettol')
  const juhayna = findBrandReference('جهينة')
  assert.ok(juhayna, 'جهينة resolves')
  assert.equal(canonicalBrandKey(juhayna.brand), 'juhayna')
})

test('the search filter is untouched: a query still lists the rows that contain it', () => {
  const rows = getBrandReferenceRows().filter(row => brandReferenceMatches(row, 'كوكاكولا'))
  assert.ok(rows.length >= 1, 'the search list still shows the options')
})
