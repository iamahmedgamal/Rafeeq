import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex, foldSearchText, searchGlobalIndex } from '../src/utils/globalSearch.js'

// C3, last piece: the index carried a row for the prayers screen and one for the radio screen, and nothing for
// the qibla card that sits in the prayers screen. The intent has to be {sub:'prayers'} because that is the tab
// the card lives in: a {sub:'qibla'} intent lands on a sub-tab that does not exist.
const index = buildGlobalSearchIndex({})
const hits = q => searchGlobalIndex(index, foldSearchText(q))

test('the qibla card is found by the words a person uses for it', () => {
  for (const q of ['قبلة', 'القبلة', 'اتجاه القبلة', 'بوصلة']) {
    const top = hits(q)[0]
    assert.ok(top, `«${q}» finds a row`)
    assert.equal(top.id, 'worship:qibla', `«${q}» finds the qibla row`)
    assert.equal(top.tab, 'worship')
    assert.equal(top.intent.sub, 'prayers', `«${q}» opens the tab the card lives in`)
  }
})

test('the qibla row says what it opens', () => {
  assert.match(String(hits('القبلة')[0].subtitle || ''), /\S/)
})
