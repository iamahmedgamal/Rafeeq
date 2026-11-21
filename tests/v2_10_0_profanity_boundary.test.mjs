import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { checkProfanity, DEFAULT_BLOCKED_WORDS } from '../src/utils/profanityFilter.js'

test('blocked word list is unchanged from the 2.9.1 baseline (this change is matching logic only)', () => {
  const src = fs.readFileSync('src/utils/profanityFilter.js', 'utf8')
  const list = src.slice(src.indexOf('export const DEFAULT_BLOCKED_WORDS'), src.indexOf('export function normalizeModerationText'))
  // sha256 of the 2.9.1 baseline list text
  assert.equal(crypto.createHash('sha256').update(list).digest('hex'), 'e487df383b37fe81e21481a7e0ea0459379ffde5a39b527a675d1b3ed824111e')
  assert.ok(DEFAULT_BLOCKED_WORDS.length > 100)
})

test('letters of neighbouring ordinary words are no longer glued together', () => {
  assert.equal(checkProfanity('شرح فوركس مجاني').ok, true)
})

test('spaced-out obfuscation of a blocked word is still caught', () => {
  assert.equal(checkProfanity('ك س م ك').ok, false)
  assert.equal(checkProfanity('كس مك').ok, false)
  assert.equal(checkProfanity('يا شرموط').ok, false)
})
