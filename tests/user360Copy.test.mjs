import test from 'node:test'
import assert from 'node:assert/strict'
import { INVITES_UNREAD, NO_INVITE_CODE, inviteCodeText, matchedInvitesText } from '../src/admin/user360Copy.js'

// «كود الدعوة: —» left the reader unable to tell "no code stored" from "the profile was never read", and the invite
// count did the same. A dash inside a sentence is not a state.

test('a stored invite code is shown as it is', () => {
  assert.equal(inviteCodeText({ referralCode: 'MONA-42' }), 'MONA-42')
})

test('no stored code says there is none', () => {
  assert.equal(inviteCodeText({}), NO_INVITE_CODE)
  assert.equal(inviteCodeText(null), NO_INVITE_CODE)
  assert.equal(inviteCodeText({ referralCode: '   ' }), NO_INVITE_CODE)
})

test('an unread profiles list never reads as zero invites', () => {
  assert.equal(matchedInvitesText(false, 0), INVITES_UNREAD)
  assert.notEqual(matchedInvitesText(false, 0), '0')
})

test('a read list states the count, including zero', () => {
  assert.equal(matchedInvitesText(true, 3), '3')
  assert.equal(matchedInvitesText(true, 0), '0')
})
