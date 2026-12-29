import test from 'node:test'
import assert from 'node:assert/strict'
import { publicPost } from '../server/_publicFeed.js'

test('a guest sees an active post without its uid, email or moderation state', () => {
  const p = publicPost('post_1', { status: 'active', room: 'transit', title: 'مترو', body: 'سؤال', uid: 'secret', email: 'a@b.c', authorName: 'منى', commentsCount: 3, createdAt: '2026-12-29T10:00:00Z' })
  assert.equal(p.id, 'post_1')
  assert.equal(p.room, 'transit')
  assert.equal(p.authorName, 'منى')
  assert.equal(p.commentsCount, 3)
  assert.ok(!('uid' in p) && !('email' in p) && !('status' in p))
})

test('held, hidden and deleted posts never reach a guest', () => {
  for (const status of ['hold', 'hidden', 'deleted', undefined]) assert.equal(publicPost('x', { status, title: 't' }), null)
})

test('a long body is cut for the preview, a short one is kept whole', () => {
  assert.equal(publicPost('x', { status: 'active', body: 'ق'.repeat(500) }).body.length, 401)
  assert.equal(publicPost('x', { status: 'active', body: 'قصير' }).body, 'قصير')
})
