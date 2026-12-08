import test from 'node:test'
import assert from 'node:assert/strict'
import {brandAliasesFor, BRAND_ALIASES} from '../src/data/brandAliases.js'

// Two barcode rows (Flamin' Hot أشكيف, ليز ستاكس) showed a glued duplicate of their own name on the
// second line: «flaminhotاشكيف» and «ليزستاكس». The canonical name of those two entries had been
// stored in its normalized form, and brandAliasesFor() hands the canonical name out with the aliases,
// so every screen that prints an alias printed the glued key. The keys are readable names again.
test('the two rows hand out readable names, never the normalized key',()=>{
  const flamin=brandAliasesFor("Flamin' Hot أشكيف")
  assert.ok(flamin.includes('فلامين هوت أشكيف'),'the Arabic name is offered')
  assert.ok(!flamin.includes('flaminhotاشكيف'),'the glued key is not offered as a name')
  const stax=brandAliasesFor('ليز ستاكس')
  assert.ok(stax.includes('Lays Stax'),'the other-language name is offered')
  assert.ok(!stax.includes('ليزستاكس'),'the glued key is not offered as a name')
})

test('the two entries still resolve to the same canonical brand they did before',()=>{
  assert.deepEqual(brandAliasesFor('ليز ستاكس'),brandAliasesFor('ليزستاكس'))
  assert.deepEqual(brandAliasesFor("Flamin' Hot أشكيف"),brandAliasesFor('flaminhotاشكيف'))
})

test('no canonical name in the table is a normalized duplicate of a readable one it sits beside',()=>{
  const glued=Object.keys(BRAND_ALIASES).filter(key=>/^[\u0600-\u06ff]+$/.test(key)&&!key.includes(' ')).filter(key=>Object.keys(BRAND_ALIASES).some(other=>other!==key&&other.replace(/ /g,'')===key))
  assert.deepEqual(glued,[],'no entry keeps a glued twin of a spaced name')
})
