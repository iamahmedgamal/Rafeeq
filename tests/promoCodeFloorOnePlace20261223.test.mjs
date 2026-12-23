// The dashboard could mint a code the redemption path refuses: admin_create accepted four characters and redeem
// demanded eight, so a short code was created and could never be spent, and every short code already in production
// answered its holder with "bad format" - a dead end. One function now decides the shape for both (23 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { promoCodeShape, PROMO_CODE_MIN, PROMO_CODE_MAX, cleanCode } from '../api/promo.js'

const src = readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')

test('the floor is one constant, and it is eight', () => {
  assert.equal(PROMO_CODE_MIN, 8)
  assert.equal(PROMO_CODE_MAX, 32)
  assert.match(src, /if \(code\.length < PROMO_CODE_MIN\)/, 'the mint path checks the same floor')
})

test('the shape function answers the four lengths the two paths disagreed about', () => {
  assert.deepEqual(promoCodeShape('ABC'), { code: 'ABC', ok: false, reason: 'format' }, 'three characters is not a code')
  assert.deepEqual(promoCodeShape('ABCD'), { code: 'ABCD', ok: false, reason: 'too_short' }, 'four characters is a real but short code')
  assert.deepEqual(promoCodeShape('abcdefgh'), { code: 'ABCDEFGH', ok: true, reason: '' }, 'eight characters is a code')
  assert.deepEqual(promoCodeShape(''), { code: '', ok: false, reason: 'format' }, 'an empty value is not a code')
  assert.equal(promoCodeShape('A'.repeat(PROMO_CODE_MAX + 1)).reason, 'format', 'past the ceiling is not a code')
  assert.equal(promoCodeShape('a-b_c9xy').ok, true, 'the allowed characters survive cleaning')
  assert.equal(promoCodeShape('a b c d e f g h').code, 'ABCDEFGH', 'spaces are stripped, not counted')
})

test('the mint path refuses a short code out loud instead of dropping it from the batch', () => {
  assert.match(src, /const tooShort = \[\.\.\.new Set\(shapes\.filter\(s => s\.reason === 'too_short'\)\.map\(s => s\.code\)\)\]/, 'short codes are collected')
  assert.match(src, /code: 'code_too_short'/, 'the refusal carries a code the client can translate')
  assert.doesNotMatch(src, /filter\(c => c\.length >= 4 && c\.length <= 32\)/, 'the old four-character filter is gone')
})

test('a short code that exists is answered after the lookup, not before it', () => {
  const lookup = src.indexOf('const promoRes = await fetch(`${base}/promoCodes/')
  const legacy = src.indexOf("if (shape.reason === 'too_short')")
  const format = src.indexOf("if (shape.reason === 'format')")
  assert.ok(format > 0 && format < lookup, 'the format refusal happens before the lookup')
  assert.ok(legacy > lookup, 'the short-code answer happens after the lookup, so it can say the code is real')
  assert.match(src, /code: 'legacy_short_code'/, 'the holder gets a code they can act on')
  assert.equal(cleanCode('abcd-'), 'ABCD-', 'dashes stay')
})
