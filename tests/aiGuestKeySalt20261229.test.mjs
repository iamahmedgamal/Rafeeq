// The guest counter is not an IP in disguise.
//
// 29 Dec 2026 (main): `guest_` + the first 16 hex of `sha256(ip)` with no salt. IPv4 is small enough to invert in
// minutes, and the same address produced the same key every day it came back - so a "counter" was a stored address
// and a way to follow one visitor across days. The counter only has to work inside one day (the daily limit resets at
// midnight), so the salt carries the day and a secret: one bucket per visitor per day, nothing that reverses to an
// address, and nothing that joins today to yesterday.
import test from 'node:test'
import assert from 'node:assert/strict'

import { guestKeyFromReq, guestSalt, utcDay } from '../api/ai.js'

const req = (ip) => ({ cf: {}, headers: { 'cf-connecting-ip': ip } })
const key = (ip, day) => guestKeyFromReq(req(ip), day)

test('the same visitor keeps one bucket inside a day', () => {
  assert.equal(key('203.0.113.9', '2026-12-29'), key('203.0.113.9', '2026-12-29'))
  assert.notEqual(key('203.0.113.9', '2026-12-29'), key('198.51.100.4', '2026-12-29'), 'two addresses are two buckets')
})

test('the same address is a different bucket tomorrow', () => {
  assert.notEqual(key('203.0.113.9', '2026-12-29'), key('203.0.113.9', '2026-12-30'), 'yesterday key cannot be joined to today')
})

test('the key is not the address: no digits of it survive, and a dictionary cannot reproduce it without the salt', async () => {
  const ip = '203.0.113.9'
  const k = key(ip, '2026-12-29')
  assert.ok(k.startsWith('guest_'), 'the prefix the counter documents are keyed by')
  assert.ok(!k.includes(ip) && !k.includes('203') && !k.includes('113'), 'no piece of the address is in the key')
  // Without the day and the secret, hashing the address alone gives a different key - which is what an attacker with
  // the key but not the salt would have to guess.
  const { createHash } = await import('node:crypto')
  const plain = 'guest_' + createHash('sha256').update(ip).digest('hex').slice(0, 16)
  assert.notEqual(k, plain, 'the unsalted hash of the address is not the key')
})

test('the salt changes with the day and with the secret, and never returns the secret', () => {
  const before = guestSalt('2026-12-29')
  assert.notEqual(before, guestSalt('2026-12-30'))
  const old = process.env.AI_GUEST_SALT
  process.env.AI_GUEST_SALT = 'a-secret-for-this-test'
  const withSecret = guestSalt('2026-12-29')
  const withSecretKey = key('203.0.113.9', '2026-12-29')
  if (old === undefined) delete process.env.AI_GUEST_SALT
  else process.env.AI_GUEST_SALT = old
  assert.notEqual(withSecret, before, 'the secret is part of the salt')
  assert.ok(!withSecret.includes('a-secret-for-this-test'), 'the salt is a hash, not the secret')
  assert.notEqual(withSecretKey, key('203.0.113.9', '2026-12-29'), 'and it changes the key, so a guessed address does not land in a real bucket')
})

test('the day is the one the daily counter is keyed by', () => {
  assert.equal(utcDay(Date.parse('2026-12-29T23:59:59Z')), '2026-12-29')
  assert.equal(utcDay(Date.parse('2026-12-30T00:00:01Z')), '2026-12-30')
})
