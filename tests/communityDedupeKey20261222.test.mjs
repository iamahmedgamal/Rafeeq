// A commentId sent with a post target was free text, and it became the dedupe key: `${targetType}_${commentId || postId}`
// for a vote and `rep_${targetType}_${commentId || postId}` for a report. A fresh value per request minted a fresh key,
// so one account could report the same post three times and hide it - the report counter is what auto-hides - and could
// vote the same post again and again to grow likes and the badges that follow them (independent review, P0).
//
// The key is now the document that was acted on. The formats are unchanged, so rows already written keep counting.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { dedupeRef } from '../api/community.js'

test('a post vote or report keys on the post, whatever commentId arrives with it', () => {
  assert.equal(dedupeRef('post', 'post_1', ''), 'post_1')
  assert.equal(dedupeRef('post', 'post_1', 'made-up'), 'post_1')
  assert.equal(dedupeRef('post', 'post_1', 'another-one'), 'post_1', 'a fresh commentId cannot mint a fresh key')
})

test('a comment keys on the comment, which has to exist under that post', () => {
  assert.equal(dedupeRef('comment', 'post_1', 'c_1'), 'c_1')
  assert.notEqual(dedupeRef('comment', 'post_1', 'c_1'), dedupeRef('comment', 'post_1', 'c_2'))
})

test('both call sites use it, and the raw commentId pattern is gone', () => {
  const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  assert.ok(src.includes('const voteId = `${targetType}_${dedupeRef(targetType, postId, commentId)}_${user.uid}`'))
  assert.ok(src.includes('const repId = `rep_${targetType}_${dedupeRef(targetType, postId, commentId)}_${user.uid}`'))
  assert.ok(!src.includes('${commentId || postId}'), 'no key is built from the raw commentId any more')
})
