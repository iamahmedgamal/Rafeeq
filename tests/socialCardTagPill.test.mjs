import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/utils/familyCard.js', import.meta.url), 'utf8')
const card = src.slice(src.indexOf('generateSocialPostCardPng'), src.indexOf('generateDhikrCardPng'))

// The tag pill was a fixed 348 wide and the label was right-aligned inside it, so «رفيق · دليلك اليومي في مصر» ran past
// the rounded edge and the last word was clipped on the card people post.
test('the tag pill is measured from its label, not fixed', () => {
  assert.match(card, /const tagW = Math\.min\(w - 144, Math\.ceil\(ctx\.measureText\(tagText\)\.width\) \+ 64\)/, 'the pill width comes from the measured label')
  assert.match(card, /const tagLeft = w - 72 - tagW/, 'the right edge stays where it was and the pill grows left')
  assert.equal(/drawRoundedRect\(ctx, w - 420, 215, 348, 56, 28\)/.test(card), false, 'the fixed 348 pill is gone')
})

test('the tag label is centred in its pill', () => {
  assert.match(card, /ctx\.textAlign = 'center'\n  ctx\.fillText\(tagText, tagLeft \+ tagW \/ 2, 252\)/, 'the label is centred in the measured pill')
})
