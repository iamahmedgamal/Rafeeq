import test from 'node:test'
import assert from 'node:assert/strict'
import { storedConversationMetrics, loadedConversationMetrics, mergeConversationPages, STORED_CONVERSATION_WINDOW } from '../src/utils/conversationMetrics.js'
import { readConversationQuery } from '../server/_conversationReads.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

test('B4 conversation user-message counts keep real zero and never estimate from message pairs', () => {
  const row = storedConversationMetrics({ messages: [{ role: 'assistant', text: 'answer', model: 'fallback:no_key' }] })
  assert.equal(row.questions, 0); assert.equal(row.fallbacks, 1); assert.equal(row.messageCount, 1)
  assert.equal(row.anonymous, null); assert.equal(STORED_CONVERSATION_WINDOW, 60)
  assert.equal(loadedConversationMetrics([{ uid: 'a', ...row }]).questions, 0)
})
test('B4 absent or malformed stored messages are unknown, while confirmed empty is zero', () => {
  for (const messages of [undefined, null, {}, [null], [{ role: 'user', text: {} }]]) {
    const result = storedConversationMetrics({ messages })
    assert.equal(result.questions, null); assert.equal(result.messageCount, null); assert.equal(result.fallbacks, null)
  }
  assert.equal(storedConversationMetrics({ messages: [] }).questions, 0)
})
test('B4 identifiers exclude absent identifiers and are not a count of people', () => {
  const result = loadedConversationMetrics([{ uid: 'same', questions: 0, fallbacks: 0 }, { uid: 'same', questions: 2, fallbacks: 1 }, { uid: '', questions: null }, {}])
  assert.equal(result.identifiers, 1); assert.equal(result.conversations, 4); assert.equal(result.questions, 2)
  assert.equal(result.unknownQuestions, 2); assert.equal(result.unknownFallbacks, 2); assert.equal(result.unknownIdentity, 4)
  assert.equal(loadedConversationMetrics(null), null)
  assert.equal(loadedConversationMetrics([]).questions, 0)
  assert.equal(loadedConversationMetrics([{}]).questions, null)
})
test('B4 fallback counts require assistant records and pagination does not double-count a document', () => {
  const row = storedConversationMetrics({ messages: [{ role: 'user', text: 'q', model: 'fallback:legacy' }, { role: 'assistant', text: 'a', model: 'gemini' }] })
  assert.equal(row.fallbacks, 0)
  assert.deepEqual(mergeConversationPages([{ docId: 'a', questions: 1 }], [{ docId: 'a', questions: 2 }, { docId: 'b' }]), [{ docId: 'a', questions: 2 }, { docId: 'b' }])
})
test('B4 failed or malformed conversation queries cannot report empty history', async () => {
  await assert.rejects(readConversationQuery('local', {}, {}, async () => new Response('', { status: 403 })), /403/)
  for (const value of [{}, [null], [{}], [{ error: {} }], [{ document: {} }]]) {
    await assert.rejects(readConversationQuery('local', {}, {}, async () => Response.json(value)), /Invalid/)
  }
  assert.deepEqual(await readConversationQuery('local', {}, {}, async () => Response.json([{ readTime: 'now' }])), [])
})
test('B4 confirmed query rows retain document identity and stored data', async () => {
  const data = { uid: 'fixture', messages: [] }
  const result = await readConversationQuery('local', {}, {}, async () => Response.json([{ document: { name: 'projects/local/databases/(default)/documents/aiConversations/test', fields: toFsDoc(data) } }]))
  assert.equal(result[0].docId, 'test'); assert.equal(result[0].uid, 'fixture'); assert.deepEqual(result[0].messages, [])
})
