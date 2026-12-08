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
  assert.match(src, /className="inline-flex min-h-11 items-center font-bold text-brand underline">\{\(\(\)=>\{try\{return new URL\(cur\.url\)\.hostname/)
  assert.equal((src.match(/inline-flex min-h-11 items-center font-bold text-brand underline/g) || []).length, 4, 'the three «المصدر» links and the embassy domain link')
})
