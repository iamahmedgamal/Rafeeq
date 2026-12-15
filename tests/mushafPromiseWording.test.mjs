import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's fifth annex, items 60 and 61: the app promised a full offline mushaf after one download, and the legal
// line about being independent sat inside that promise. The wording now says what the app does, and the legal line
// stands alone under the card.
const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('no screen promises a full download up front', () => {
  assert.ok(!src.includes('أوفلاين بعد أول تحميل'), 'the old promise is still on a screen')
  assert.match(src, /مصحف كامل، بيحمّل الصفحات وقت القراءة/)
})

test('the legal line is its own line, outside the promise', () => {
  assert.ok(!/وإذاعة القرآن\. رفيق تطبيق مصري مستقل/.test(src), 'the legal line is still glued to the promise')
  // 15 Dec: the first-run card is dark now, so the line carries the light-on-dark colour. What this test holds is
  // that it is its own paragraph under the card, in the same words, not the colour it happens to use.
  assert.match(src, /<p className="mt-3 text-center text-xs leading-6 text-slate-400">رفيق تطبيق مصري مستقل ولا يمثل جهة رسمية\.<\/p>/)
})
