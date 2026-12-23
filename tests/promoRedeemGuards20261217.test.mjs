import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const source = fs.readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
const redeem = source.slice(source.indexOf("if (action === 'redeem')"), source.indexOf("if(action==='reply_payment_request')"))

test('redeem needs a verified email, like payment proof and Play verify', () => {
  assert.match(redeem, /user\.isAnonymous \|\| !user\.email \|\| !user\.emailVerified/)
})

test('redeem refuses a stored duration outside the mint-time bounds', () => {
  assert.match(redeem, /Number\.isInteger\(days\) \|\| days < 1 \|\| days > 365/)
  assert.doesNotMatch(redeem, /Math\.max\(1, Number\(promo\.durationDays/)
})

test('redeem updates the subscription partially, keeping Play fields', () => {
  assert.match(redeem, /partialUpdateWrite\(`projects\/\$\{sa\.project_id\}\/databases\/\(default\)\/documents\/subscriptions\/\$\{user\.uid\}`/)
  assert.match(redeem, /familySynced: familySync\.ok/)
})

test('minting dedupes codes and refuses an inverted window', () => {
  // Dedupe now runs over the shape results, so the same floor that decides a mint decides the dedupe (23 Dec 2026).
  assert.match(source, /\[\.\.\.new Set\(shapes\.filter\(s => s\.ok\)\.map\(s => s\.code\)\)\]/)
  assert.match(source, /Date\.parse\(endIso\) <= Date\.parse\(startIso\)/)
})
