import test from 'node:test'
import assert from 'node:assert/strict'
import { fillInviteCode } from '../src/utils/inviteMessage.js'

test('the token is filled whatever case and spacing the template uses', () => {
  assert.equal(fillInviteCode('كود {CODE} هنا', 'AB12'), 'كود AB12 هنا')
  assert.equal(fillInviteCode('كود {code} هنا', 'AB12'), 'كود AB12 هنا')
  assert.equal(fillInviteCode('كود { Code } هنا', 'AB12'), 'كود AB12 هنا')
})

test('a template with no token still carries the code', () => {
  assert.equal(fillInviteCode('نزّل التطبيق من هنا', 'AB12'), 'نزّل التطبيق من هنا AB12')
  assert.equal(fillInviteCode('', 'AB12'), 'AB12')
})

test('no code means no stray braces in the message', () => {
  const out = fillInviteCode('كود {CODE} عشان تاخد نقاط', '')
  assert.ok(!out.includes('{'), 'no raw token reaches the reader')
  assert.ok(!out.includes('CODE'), 'no token name reaches the reader')
})
