import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { searchWords, wordsMatch } from '../src/utils/searchWords.js'

test('a metro station matches whether or not the query carries the «ال»', () => {
  assert.ok(wordsMatch('محطة المترو', 'محطة مترو'))
  assert.ok(wordsMatch('محطة المترو', 'المترو'))
  assert.ok(wordsMatch('محطة مترو الأنفاق', 'مترو'))
  assert.ok(wordsMatch('المعادي', 'معادي'))
  assert.ok(wordsMatch('المعادي', 'المعادي'))
})

test('digits and Latin letters still match and are never dropped', () => {
  assert.ok(wordsMatch('خط 2 - المنيب', 'خط 2'))
  assert.ok(wordsMatch('خط 2', '2'))
  assert.ok(wordsMatch('L3', 'l3'))
  assert.ok(wordsMatch('خط L3', 'L3'))
  assert.ok(wordsMatch('خط ٢', 'خط 2'), 'Arabic-Indic digits fold to Latin')
  assert.deepEqual(searchWords('خط 2'), ['خط', '2'])
  assert.deepEqual(searchWords('L3'), ['l3'])
})

test('every query word has to appear, in any order, and an empty query matches everything', () => {
  assert.ok(wordsMatch('محطة المترو - الخط الثاني', 'الثاني مترو'))
  assert.ok(!wordsMatch('محطة المترو', 'محطة الأتوبيس'))
  assert.ok(wordsMatch('أي حاجة', ''))
  assert.ok(wordsMatch('أي حاجة', '   '))
})

test('the transit boxes use this rule instead of one literal run', () => {
  const src = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.match(src, /wordsMatch/)
  assert.ok(!src.includes('includes(catalogSearchKey(stQ))'), 'metro picker still matches one literal run')
  assert.ok(!src.includes('.includes(brtQ.trim())'), 'BRT picker still matches one literal run')
  assert.ok(!src.includes('String(x.route||\'\').toLowerCase().includes(q)'), 'intercity box still matches one literal run')
})
