import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ltrRange } from '../src/utils/bidi.js'

// Ahmed, 9 Dec: «الشريحة 4 (350-201 ك.و.س)» reads backwards on screen. The numbers and the range in the data are
// right; the bidi algorithm reverses a neutral dash between two weak numbers. The fix is in the render.
test('a number range is marked left-to-right so an Arabic sentence cannot reverse it', () => {
  const out = ltrRange('الشريحة 4 (201–350 ك.و.س)')
  assert.ok(out.includes('\u200e201–350\u200e'), 'the range carries its direction marks')
  assert.equal(out.replace(/\u200e/g, ''), 'الشريحة 4 (201–350 ك.و.س)', 'the numbers and the words are untouched')
  assert.equal(ltrRange('سعر موحد 2.3 جنيه'), 'سعر موحد 2.3 جنيه', 'a single number is left alone')
  assert.equal(ltrRange('أكثر من 30 م³'), 'أكثر من 30 م³')
  assert.equal(ltrRange(undefined), undefined)
})

test('the bills chips go through the range helper and the profile email is no longer cut with dots', () => {
  const bill = readFileSync('src/components/BillCalculator.jsx', 'utf8')
  assert.match(bill, /ltrRange\(slabEn\(elecRes\.slabLabel,en\)\)/, 'the electricity chip is not marked')
  assert.match(bill, /ltrRange\(slabEn\(waterRes\.slabLabel,en\)\)/, 'the water chip is not marked')
  assert.match(bill, /ltrRange\(gasRes\.tier\)/, 'the gas tier is not marked')
  const app = readFileSync('src/App.jsx', 'utf8')
  assert.ok(!app.includes('truncate text-xs leading-5 text-white/60'), 'the profile email is truncated again')
  assert.match(app, /break-all text-xs leading-5 text-white\/60/, 'the profile email does not wrap')
})
