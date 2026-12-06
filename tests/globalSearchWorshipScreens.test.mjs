import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex, foldSearchText, searchGlobalIndex } from '../src/utils/globalSearch.js'

// C3: the name of a screen has to open the screen. «مواقيت الصلاة» and «راديو» returned nothing against the
// whole index, though the worship group held 130 records and the app has both screens.
const index = buildGlobalSearchIndex({})
const hits = q => searchGlobalIndex(index, foldSearchText(q))

test('the prayer times screen is found by its own name', () => {
  const top = hits('مواقيت الصلاة')[0]
  assert.ok(top, '«مواقيت الصلاة» finds a row')
  assert.equal(top.tab, 'worship')
  assert.equal(top.intent.sub, 'prayers')
})

test('the radio screen is found by its own name', () => {
  const top = hits('راديو')[0]
  assert.ok(top, '«راديو» finds a row')
  assert.equal(top.tab, 'worship')
  assert.equal(top.intent.sub, 'radio')
})

test('a screen row says what it opens', () => {
  for (const q of ['مواقيت الصلاة', 'راديو']) {
    assert.ok(String(hits(q)[0].subtitle || '').trim(), `${q} row carries a subtitle`)
  }
})
