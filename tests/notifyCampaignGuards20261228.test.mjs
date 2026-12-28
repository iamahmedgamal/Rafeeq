// 28 Dec 2026 (main, on Ahmed's rule): a campaign must not reach thousands of phones as an empty ping.
//
// Three promises, and each one is a refusal: a body shorter than a sentence, a broadcast with no title of its own, and
// a send whose message was edited after the preview. The preview hash is the handshake - the client computes it from
// what it showed the sender, the server recomputes it from the request it received, and they must agree.
import test from 'node:test'
import assert from 'node:assert/strict'
import { MIN_BODY, previewHashOf as serverHash } from '../api/notify.js'
import { MIN_NOTIFY_BODY, previewHashOf as clientHash } from '../src/utils/notifyPreview.js'

const message = { title: 'تحديث رفيق 2.12.0', body: 'الودجت بقى فيه الساعة والشريط مظبوط.', targetTab: 'home', all: true, uids: [] }

test('the two sides compute the same preview hash for the same message', () => {
  assert.equal(MIN_NOTIFY_BODY, MIN_BODY, 'the dashboard and the server must refuse at the same length')
  assert.equal(clientHash(message), serverHash(message))
  assert.equal(clientHash({ ...message, all: false, uids: ['b', 'a'] }), serverHash({ ...message, all: false, uids: ['a', 'b'] }), 'the target order is not part of the message')
})

test('an edited message is a different hash, so a send after the preview cannot slip through', () => {
  const shown = clientHash(message)
  assert.notEqual(clientHash({ ...message, body: message.body + ' وكمان إصلاح تاني.' }), shown)
  assert.notEqual(clientHash({ ...message, title: message.title + '!' }), shown)
  assert.notEqual(clientHash({ ...message, all: false, uids: ['someone'] }), shown)
})

test('the floor is a sentence, not a character', () => {
  assert.ok(MIN_BODY >= 12)
  assert.ok('تمام'.length < MIN_BODY)
  assert.ok('الودجت بقى فيه الساعة والشريط مظبوط.'.length >= MIN_BODY)
})
