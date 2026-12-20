import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { BRAND_TIER_IDS, normalizeBrandTierDocument, brandTierVocabulary } from '../src/utils/brandTierDocument.js'

test('no document means the code words, for every tier', () => {
  const v = brandTierVocabulary(null)
  assert.equal(Object.keys(v).length, BRAND_TIER_IDS.length)
  for (const id of BRAND_TIER_IDS) assert.equal(v[id].ar, BOYCOTT_TIERS[id].ar)
})

test('a document rewords a tier and leaves the rest on the code words', () => {
  const doc = { tiers: { 'owner-ruling': { ar: 'مقاطعة', en: 'Boycotted' } } }
  const v = brandTierVocabulary(doc)
  assert.equal(v['owner-ruling'].ar, 'مقاطعة')
  assert.equal(v['not-ruled'].ar, BOYCOTT_TIERS['not-ruled'].ar)
})

test('a document may not reclassify a tier', () => {
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: 'x', en: 'y', kind: 'clear' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: 'x', en: 'y', tone: 'clear' } } }), null)
})

test('an unknown tier, an empty label or markup refuses the whole document', () => {
  assert.equal(normalizeBrandTierDocument({ tiers: { 'made-up': { ar: 'x', en: 'y' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: '   ', en: 'y' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: '<b>x</b>', en: 'y' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: {} }), null)
})

test('the list form is accepted and the code kind and tone always win', () => {
  const doc = { tiers: [{ id: 'owner-ruling', ar: 'أ', en: 'A' }] }
  const v = brandTierVocabulary(doc)
  assert.equal(v['owner-ruling'].kind, BOYCOTT_TIERS['owner-ruling'].kind)
  assert.equal(v['owner-ruling'].tone, BOYCOTT_TIERS['owner-ruling'].tone)
})
