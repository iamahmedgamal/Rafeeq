import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { brandCardPresentation, brandAdminVerdictWord } from '../src/utils/brandPresentation.js'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'

const source = fs.readFileSync(new URL('../src/admin/AdminBrandReference.jsx', import.meta.url), 'utf8')

// The review list used to translate the tier kind itself, so bds-priority (kind 'primary') read as
// «غير محدد» while the app showed a boycott. It now takes the word from the admin verdict word, which is the
// card face for a ruled row and the internal «مش عارف» for a row nobody ruled on.
test('admin review list takes the verdict word from the app card face, not from the tier kind', () => {
  assert.match(source, /import \{ brandAdminVerdictWord \} from '\.\.\/utils\/brandPresentation'/)
  assert.match(source, /const verdictWord = row => brandAdminVerdictWord\(row \|\| null\)/)
  assert.doesNotMatch(source, /tierWord/)
  assert.doesNotMatch(source, /kind === 'boycott'/)
})

test('a BDS priority row reads as a boycott in the review list, not as unknown', () => {
  assert.equal(brandCardPresentation({ brand: 'Test Brand', tier: 'bds-priority' }).ar, 'مقاطعة')
  assert.equal(brandCardPresentation({ brand: 'Test Brand', tier: 'bds-pressure' }).ar, 'مقاطعة')
})

test('every tier has a verdict word and none of them falls back to the unknown placeholder', () => {
  for (const tier of Object.keys(BOYCOTT_TIERS)) {
    const word = brandAdminVerdictWord({ brand: 'Tier Probe', tier })
    assert.ok(word && word.trim(), tier + ' has no word')
    assert.notEqual(word, 'غير محدد', tier + ' falls back to the unknown placeholder')
  }
})

// Ahmed, 15 Dec: a boycott line reads yes or no with a source, never "not sure". The card face therefore prints
// nothing for a row nobody ruled on, while the dashboard keeps a word so a reviewer can still name the row.
test('a tier nobody ruled on has an admin word and prints nothing on the card face', () => {
  const unruled = ['not-ruled', 'brand-identity', 'egypt-press-documented', 'egypt-press-reported-list']
  for (const tier of unruled) {
    assert.equal(brandCardPresentation({ brand: 'Tier Probe', tier }).ar, '', tier + ' prints a word to a shopper')
    assert.ok(brandAdminVerdictWord({ brand: 'Tier Probe', tier }).trim(), tier + ' has no admin word')
  }
  for (const tier of ['owner-ruling', 'bds-priority', 'egypt-local-verified']) {
    assert.equal(brandAdminVerdictWord({ brand: 'Tier Probe', tier }), brandCardPresentation({ brand: 'Tier Probe', tier }).ar, tier + ' reads differently in the dashboard than on the card')
  }
})
