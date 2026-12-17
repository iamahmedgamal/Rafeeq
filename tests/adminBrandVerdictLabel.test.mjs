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
  assert.match(source, /const verdictWord = \(row, lang='ar'\) => brandAdminVerdictWord\(row \|\| null, lang\)/)
  assert.doesNotMatch(source, /tierWord/)
  assert.doesNotMatch(source, /kind === 'boycott'/)
})

test('a BDS priority row reads as a boycott in the review list, not as unknown', () => {
  assert.equal(brandCardPresentation({ brand: 'Test Brand', tier: 'bds-priority' }).ar, 'مقاطعة')
  assert.equal(brandCardPresentation({ brand: 'Test Brand', tier: 'bds-pressure' }).ar, 'مقاطعة')
})

// Muse, 16 Dec 2026: nothing appears in place of an unknown verdict, in the app or in the dashboard. A tier nobody
// ruled on therefore has no word in either place, so this test now checks the ruled tiers only and checks that no
// tier prints the removed placeholder.
test('every ruled tier has a verdict word and no tier falls back to the unknown placeholder', () => {
  const unruled = new Set(['not-ruled', 'brand-identity', 'egypt-press-documented', 'egypt-press-reported-list'])
  for (const tier of Object.keys(BOYCOTT_TIERS).filter(t => !unruled.has(t))) {
    const word = brandAdminVerdictWord({ brand: 'Tier Probe', tier })
    assert.ok(word && word.trim(), tier + ' has no word')
  }
  for (const tier of Object.keys(BOYCOTT_TIERS)) {
    assert.notEqual(brandAdminVerdictWord({ brand: 'Tier Probe', tier }), 'مش عارف', tier + ' still prints the removed placeholder')
    assert.notEqual(brandAdminVerdictWord({ brand: 'Tier Probe', tier }), 'غير محدد', tier + ' falls back to an unknown placeholder')
  }
})

// Ahmed, 15 Dec: a boycott line reads yes or no with a source, never "not sure". Muse, 16 Dec: nothing appears in
// place of an unknown verdict. So a row nobody ruled on prints nothing on the card face and nothing in the dashboard
// either; the row itself stays in the list.
test('a tier nobody ruled on prints nothing on the card face and nothing in the dashboard', () => {
  const unruled = ['not-ruled', 'brand-identity', 'egypt-press-documented', 'egypt-press-reported-list']
  for (const tier of unruled) {
    assert.equal(brandCardPresentation({ brand: 'Tier Probe', tier }).ar, '', tier + ' prints a word to a shopper')
    assert.equal(brandAdminVerdictWord({ brand: 'Tier Probe', tier }), '', tier + ' prints a word in the dashboard')
  }
  for (const tier of ['owner-ruling', 'bds-priority', 'egypt-local-verified']) {
    assert.equal(brandAdminVerdictWord({ brand: 'Tier Probe', tier }), brandCardPresentation({ brand: 'Tier Probe', tier }).ar, tier + ' reads differently in the dashboard than on the card')
  }
})
