// A paying Google Play subscriber who deleted their account and signed up again could never get Pro back: deletion
// blanks playPurchases.uid and stamps accountDeletedAt, and the verify path read that blank as "belongs to another
// account" - so every attempt answered 409 while Google kept billing them (independent review, W4-1).
//
// mayClaimPlayToken is the one rule both checks use. This test states it case by case, because the difference between
// "another account's token" and "a released token" is the whole point and it is invisible in the code path.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { mayClaimPlayToken } from '../api/promo.js'

const uid = 'u_new'

test('a token bound to another live account cannot move', () => {
  assert.equal(mayClaimPlayToken({ tokenOwner: { uid: 'u_other' }, uid }), false)
  // Even when the purchase names this account: a bound token wins.
  assert.equal(mayClaimPlayToken({ tokenOwner: { uid: 'u_other' }, accountId: uid, uid }), false)
})

test('a token this account already owns can be verified again', () => {
  assert.equal(mayClaimPlayToken({ tokenOwner: { uid }, accountId: uid, uid }), true)
})

test('a token released by account deletion is claimable again', () => {
  assert.equal(mayClaimPlayToken({ tokenOwner: { uid: '', accountDeletedAt: '2026-12-20T10:00:00.000Z' }, accountId: 'u_old', uid }), true)
})

test('a blank uid without a deletion stamp is not a release', () => {
  assert.equal(mayClaimPlayToken({ tokenOwner: { uid: '' }, uid }), true, 'an unbound record is a first claim')
  assert.equal(mayClaimPlayToken({ tokenOwner: { uid: '', accountDeletedAt: '' }, accountId: 'u_old', uid }), false)
})

test('a fresh token cannot name someone else', () => {
  assert.equal(mayClaimPlayToken({ tokenOwner: null, accountId: 'u_old', uid }), false)
  assert.equal(mayClaimPlayToken({ tokenOwner: null, accountId: uid, uid }), true)
  assert.equal(mayClaimPlayToken({ tokenOwner: null, accountId: '', uid }), true)
})

test('the handler asks the rule, for both the token and the one it replaced', () => {
  const src = fs.readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
  const calls = src.split('\n').filter(l => l.includes('!mayClaimPlayToken({'))
  assert.equal(calls.length, 2, 'the token and the linked token both go through the rule')
})
