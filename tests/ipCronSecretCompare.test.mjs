// The price cron answers to a bearer secret and to nothing else. It compared that secret with `!==`, which leaks
// how much of a guess matched through timing; every other cron endpoint in this repo already compares with
// crypto.timingSafeEqual through secretMatchReason. This keeps the price cron on the same comparison.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { secretMatches, secretMatchReason } from '../server/_cronSecret.js'

const source = readFileSync(new URL('../api/ip.js', import.meta.url), 'utf8')

test('the price cron compares its secret with the shared constant-time helper', () => {
  assert.match(source, /import\s*\{[^}]*secretMatches[^}]*\}\s*from\s*'\.\.\/server\/_cronSecret\.js'/, 'api/ip.js imports secretMatches from the one cron-secret module')
  assert.doesNotMatch(source, /headers\['authorization'\]\s*!==/, 'no plain string comparison of the authorization header')
})

test('the shared helper refuses what it should, and says why', () => {
  const secret = 'a'.repeat(32)
  assert.equal(secretMatches('Bearer ' + secret, secret), true)
  assert.equal(secretMatches('Bearer ' + 'a'.repeat(31) + 'b', secret), false)
  assert.equal(secretMatches('Bearer short', secret), false)
  assert.equal(secretMatches(undefined, secret), false)
  assert.equal(secretMatchReason(undefined, secret), 'header_missing')
  assert.equal(secretMatchReason('Bearer x', ''), 'secret_missing')
  assert.equal(secretMatchReason('Bearer x', 'short'), 'secret_short')
})
