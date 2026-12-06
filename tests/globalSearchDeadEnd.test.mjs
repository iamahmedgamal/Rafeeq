import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex, foldSearchText, suggestGlobalSearches } from '../src/utils/globalSearch.js'

// C2: «البطاقة ضاعت» printed «مفيش نتائج» with nothing to press, because the engine dropped «ضاعت», kept «البطاقة»
// with its «ال», and no row's title contains that spelling. A single filler word («ضاعت») also ended with no
// action at all, so the panel had nothing to offer the person who typed it.
const index = buildGlobalSearchIndex({})
const ask = (q) => suggestGlobalSearches(index, foldSearchText(q), { raw: q })

test('a single-word dead end still offers the action', () => {
  const r = ask('ضاعت')
  assert.ok(r.action, 'a one-word query gets an action instead of nothing')
  assert.equal(r.action.tab, 'services')
  assert.deepEqual(r.suggestions, [], 'and no invented rows')
})

test('«البطاقة ضاعت» offers the card rows the «ال» was hiding', () => {
  const r = ask('البطاقة ضاعت')
  assert.ok(r.suggestions.length >= 1 && r.suggestions.length <= 3, `suggestions ${r.suggestions.length}`)
  assert.equal(r.suggestions[0].group, 'services')
  assert.ok(String(r.label || '').includes('البطاقة'), `the label keeps the person's own word: ${r.label}`)
})

test('a query that already matches is unchanged', () => {
  const r = ask('مواقيت الصلاة')
  assert.ok(r.action, 'a matching query keeps its action')
  assert.ok(r.suggestions.length >= 1)
})

test('an office query still offers the nearest office', () => {
  const r = ask('مكتب بريد')
  assert.equal(r.action.kind, 'nearest-office')
})
