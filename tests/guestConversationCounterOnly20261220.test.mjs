import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { keepsConversation } from '../api/ai.js'
import { storedConversationMetrics } from '../src/utils/conversationMetrics.js'

// 20 Dec 2026: a visitor gets a counter and nothing else. Three stored guest documents were cleared and the rest of
// the visitor population (the app's anonymous sign-in) was left for Ahmed to decide on; this file pins the server rule
// so a guest document cannot come back, and pins that the dashboard reads a text-less row honestly.
test('a visitor never keeps a conversation: no token, or the app anonymous sign-in', () => {
  assert.equal(keepsConversation(null), false)
  assert.equal(keepsConversation(undefined), false)
  assert.equal(keepsConversation({}), false)
  assert.equal(keepsConversation({ uid: '', isAnonymous: true }), false)
  assert.equal(keepsConversation({ uid: 'anonLocalId123', isAnonymous: true }), false)
  assert.equal(keepsConversation({ uid: 'anonLocalId123', isAnonymous: false }), true)
  assert.equal(keepsConversation({ uid: 'realPerson123', email: 'p@example.invalid', isAnonymous: false }), true)
  // an id that cannot be placed in a Firestore path is not a person we can store for
  assert.equal(keepsConversation({ uid: '../bad', isAnonymous: false }), false)
  assert.equal(keepsConversation({ uid: 'a/b', isAnonymous: false }), false)
})

test('the ask handler stores through that gate only, and the counter still runs for a visitor', () => {
  const source = fs.readFileSync(new URL('../api/ai.js', import.meta.url), 'utf8')
  assert.ok(source.includes('const signedIn = keepsConversation(user)'))
  assert.ok(source.includes('const ownerId = signedIn ? user.uid : \'\''))
  assert.ok(source.includes('const canStore = !!(ownerId && base && fsHeaders && convId)'))
  // the old fallback that stored under the hashed guest address must not come back
  assert.ok(!source.includes("isSafeId(uid) ? uid : ''"))
  assert.ok(!/ownerId\s*=\s*[^\n]*\?\?\s*uid/.test(source))
  // the daily limit is counted before the store decision and does not depend on it
  const counter = source.indexOf('rateLimits/${encodeURIComponent(rlId)}')
  const gate = source.indexOf('const signedIn = keepsConversation(user)')
  assert.ok(counter > 0 && gate > counter)
})

test('a stored row with no messages reads as no text, never as zero messages', () => {
  const stripped = storedConversationMetrics({ uid: 'guest_abc', updatedAt: '2026-12-20T20:00:00Z' })
  assert.equal(stripped.messageDataAvailable, false)
  assert.equal(stripped.messageCount, null)
  assert.equal(stripped.questions, null)
  assert.equal(stripped.fallbacks, null)
  assert.equal(stripped.lastQuestion, '')
  const kept = storedConversationMetrics({ uid: 'real1', messages: [{ role: 'user', text: 'سؤال' }, { role: 'assistant', text: 'رد', model: 'gemini-3.5-flash-lite' }] })
  assert.equal(kept.messageDataAvailable, true)
  assert.equal(kept.messageCount, 2)
  assert.equal(kept.questions, 1)
})
