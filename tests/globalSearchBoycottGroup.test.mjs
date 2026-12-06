import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex, foldSearchText, searchGlobalIndex, groupGlobalResults, searchGroupLabel } from '../src/utils/globalSearch.js'

// C4, third of its three places: the group a boycott search lands in is named for the surface it opens, the
// same words as the tile, so «مقاطعة» does not lead to a heading that never says the word.
test('the group a boycott search lands in carries the word', () => {
  const index = buildGlobalSearchIndex({})
  const groups = groupGlobalResults(searchGlobalIndex(index, foldSearchText('مقاطعة')))
  assert.ok(groups.length > 0, '«مقاطعة» returns a group')
  assert.equal(searchGroupLabel(groups[0].group), 'مقاطعة المنتجات')
})
