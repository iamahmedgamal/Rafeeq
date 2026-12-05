import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { brandCardPresentation } from '../src/utils/brandPresentation.js'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'

const source = fs.readFileSync(new URL('../src/admin/AdminBrandReference.jsx', import.meta.url), 'utf8')

// The review list used to translate the tier kind itself, so bds-priority (kind 'primary') read as
// «غير محدد» while the app showed a boycott. It now takes the word straight from the card face.
test('admin review list takes the verdict word from the app card face, not from the tier kind', () => {
  assert.match(source, /import \{ brandCardPresentation \} from '\.\.\/utils\/brandPresentation'/)
  assert.match(source, /const verdictWord = row => brandCardPresentation\(row \|\| null\)\.ar/)
  assert.doesNotMatch(source, /tierWord/)
  assert.doesNotMatch(source, /kind === 'boycott'/)
})

test('a BDS priority row reads as a boycott in the review list, not as unknown', () => {
  assert.equal(brandCardPresentation({ brand: 'Test Brand', tier: 'bds-priority' }).ar, 'مقاطعة')
  assert.equal(brandCardPresentation({ brand: 'Test Brand', tier: 'bds-pressure' }).ar, 'مقاطعة')
})

test('every tier has a verdict word and none of them falls back to the unknown placeholder', () => {
  for (const tier of Object.keys(BOYCOTT_TIERS)) {
    const word = brandCardPresentation({ brand: 'Tier Probe', tier }).ar
    assert.ok(word && word.trim(), tier + ' has no word')
    assert.notEqual(word, 'غير محدد', tier + ' falls back to the unknown placeholder')
  }
})
