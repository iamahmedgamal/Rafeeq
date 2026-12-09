import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the currency refresh button and every source link in the currency and embassy cards is at least
// 44px tall to tap.
const src = readFileSync(new URL('../src/components/Abroad.jsx', import.meta.url), 'utf8')

test('the currency refresh button is 44px tall', () => {
  assert.match(src, /className="inline-flex min-h-11 items-center rounded-lg border border-softgray px-3 text-xs font-bold text-brand/)
})

test('every source link in the currency and embassy cards is 44px tall', () => {
  assert.match(src, /className="inline-flex min-h-11 items-center underline">\{trEn\('كل البنوك على جنيه'/)
  assert.match(src, /className="inline-flex min-h-11 items-center text-brand underline">\{trEn\('جنيه'/)
  // The embassy card's own «مصدر بيانات البعثة» link left the screen for the sources page (Ahmed, 9 Dec), so the
  // tap-target rule has nothing to cover there: the card must carry no source anchor at all.
  assert.equal(src.includes('new URL(cur.url).hostname'), false, 'the embassy source link left the card')
  assert.equal((src.match(/\{trEn\('المصدر', lang\)\}<\/a>/g) || []).length, 0, 'no «المصدر» link is left in the cards')
})
