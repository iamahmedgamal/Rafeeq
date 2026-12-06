import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex, foldSearchText, searchGlobalIndex, suggestGlobalSearches } from '../src/utils/globalSearch.js'

// C2: a query that found nothing printed «مفيش نتائج» and stopped. It now drops the weakest word and offers
// rows that do exist, plus one action, instead of a dead end.
const index = buildGlobalSearchIndex({})
const suggest = q => suggestGlobalSearches(index, foldSearchText(q))
const direct = q => searchGlobalIndex(index, foldSearchText(q)).length

test('a dead end offers real rows drawn from the same index', () => {
  for (const q of ['البطاقة ضاعت', 'رخصة القيادة ضاعت']) {
    assert.equal(direct(q), 0, `${q} finds nothing on its own`)
    const s = suggest(q)
    assert.ok(s.suggestions.length > 0, `${q} gets suggestions`)
    assert.ok(s.suggestions.length <= 3, `${q} offers at most three`)
    assert.ok(s.suggestions.every(r => r.id && r.title && r.intent), 'every suggestion is a real record that opens something')
  }
})

test('the dropped word is the filler, not the thing being searched for', () => {
  const s = suggest('البطاقة ضاعت')
  assert.equal(s.dropped, 'ضاعت')
  assert.equal(s.query, foldSearchText('البطاقة'))
})

test('a single word is not a dead end the suggestions can work on', () => {
  assert.deepEqual(suggest('ضاعت').suggestions, [])
})

test('the action follows what the query reads like', () => {
  assert.equal(suggest('مش لاقي مكتب').action.kind, 'nearest-office')
  assert.equal(suggest('البطاقة ضاعت').action.kind, 'browse-services')
  assert.equal(suggest('البطاقة ضاعت').action.tab, 'services')
})

test('the suggestion line keeps the words as the person typed them', () => {
  const s = suggestGlobalSearches(index, foldSearchText('البطاقة ضاعت'), { raw: 'البطاقة ضاعت' })
  assert.equal(s.label, 'البطاقة')
})

test('a suggestion shows the words that were searched for, and no row is padded in', () => {
  for (const q of ['البطاقة ضاعت', 'رخصة القيادة ضاعت']) {
    const s = suggest(q)
    assert.ok(s.suggestions.length > 0)
    for (const r of s.suggestions) {
      for (const w of s.query.split(' ')) assert.ok(r.titleKey.includes(w), `${r.title} shows «${w}»`)
    }
  }
  // nothing in the index has «مش مكتب» in a title, so the panel offers the action and no rows
  const place = suggest('مش لاقي مكتب')
  assert.deepEqual(place.suggestions, [])
  assert.equal(place.action.kind, 'nearest-office')
})
