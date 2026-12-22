// The notification body carried the commenter's text whole: one comment could push a wall of someone else's words into
// the post owner's inbox and onto their phone, and a run of comments multiplied it (independent review). Mentions
// already sliced to 160 - this is the same cap for every notification that echoes a member's text.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { notificationPreview } from '../api/community.js'

test('a long comment becomes one line of 160 characters at most', () => {
  const out = notificationPreview('كلمة '.repeat(200))
  assert.ok(out.length <= 160, `length ${out.length}`)
  assert.ok(!out.includes('\n'))
  assert.ok(out.endsWith('\u2026'))
})

test('newlines collapse, so a comment cannot lay out its own notification', () => {
  assert.equal(notificationPreview('أول سطر\n\nتاني سطر\tتالت'), 'أول سطر تاني سطر تالت')
})

test('a cut on an emoji does not leave half a character', () => {
  const out = notificationPreview('a'.repeat(158) + '\u{1F600}'.repeat(10))
  assert.ok(out.length <= 160, `length ${out.length}`)
  assert.ok(!/[\uD800-\uDBFF]$/.test(out.slice(0, -1)), 'no lone high surrogate before the ellipsis')
  assert.equal(out.slice(-1), '\u2026')
})

test('empty and missing text stay empty', () => {
  assert.equal(notificationPreview(''), '')
  assert.equal(notificationPreview(undefined), '')
  assert.equal(notificationPreview(null), '')
})

test('every notification that echoes member text goes through it', () => {
  const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  assert.equal((src.match(/text: notificationPreview\(/g) || []).length, 3, 'reply, on-post and mention')
  // The one remaining raw `text: cleanBody` is the staff-written direct message, not a member's words echoed back.
  const dm = src.indexOf("if (action === 'admin_dm_user') {")
  const raw = src.indexOf('text: cleanBody,')
  assert.ok(dm > -1 && raw > dm, 'no member text reaches a notification uncapped')
})
