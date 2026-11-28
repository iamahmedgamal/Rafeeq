import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { postEditAllowed, POST_EDIT_FREE_MINUTES } from '../src/utils/postEditWindow.js'

const now = Date.parse('2026-11-28T10:00:00Z')
const ago = m => new Date(now - m * 60000).toISOString()

test('free users can edit their own post for 15 minutes, Pro any time', () => {
  assert.equal(POST_EDIT_FREE_MINUTES, 15)
  assert.equal(postEditAllowed(ago(0), false, now), true)
  assert.equal(postEditAllowed(ago(14.9), false, now), true)
  assert.equal(postEditAllowed(ago(15.1), false, now), false)
  assert.equal(postEditAllowed(ago(60 * 24 * 30), false, now), false)
  assert.equal(postEditAllowed(ago(60 * 24 * 30), true, now), true)
})
test('missing or invalid createdAt never opens the free window; Firestore timestamps work', () => {
  for (const v of [undefined, null, '', 'nope']) assert.equal(postEditAllowed(v, false, now), false)
  assert.equal(postEditAllowed({ seconds: (now - 5 * 60000) / 1000 }, false, now), true)
  assert.equal(postEditAllowed({ toDate: () => new Date(now - 20 * 60000) }, false, now), false)
  assert.equal(postEditAllowed(ago(-30), false, now), false, 'a future createdAt is not a free window')
})
test('server enforces the same window and the client uses the shared helper', () => {
  const api = fs.readFileSync('api/community.js', 'utf8')
  assert.ok(api.includes('postEditAllowed(post.createdAt, isPro)'))
  assert.ok(api.includes('!staffOk && !postEditAllowed'))
  const ui = fs.readFileSync('src/components/Community.jsx', 'utf8')
  assert.ok(ui.includes('isOwner && postEditAllowed(p.createdAt, isPro)'))
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  assert.ok(/match \/communityPosts\/\{pid\}[\s\S]*?allow write: if false;/.test(rules), 'post writes stay server-only')
})
