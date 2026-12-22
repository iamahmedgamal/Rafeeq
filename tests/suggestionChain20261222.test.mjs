// The AI suggestion queue, exercised instead of described. The two tests the queue was missing (22 Dec 2026): the
// failure path is called with a writer that throws, and the whole chain runs once - a question the assistant could not
// answer becomes a row with via:'ai', and a reviewer's decision lands on that same row.
//
// Nothing here touches the network: the writer and the Firestore reads are fakes, which is the point - the row and the
// decision are what is being proved, not the transport.
import assert from 'node:assert/strict'
import test from 'node:test'

import { FILING_FAILURE_REASON, fileMissingSuggestion } from '../server/_suggestionFiling.js'
import { reviewSuggestion } from '../server/_suggestions.js'
import { partialUpdateWrite } from '../server/_firebaseAdmin.js'
import { missingSuggestion } from '../src/utils/suggestions.js'

const filed = missingSuggestion({
  uid: 'u1',
  question: 'إيه خط المترو اللي بيروح مدينة نصر من رمسيس؟',
  answer: 'معرفتش ألاقي خط بيوصل مباشرة.',
  searched: 'دورت في خطوط المترو والمحطات',
  searchedKind: 'no-match',
  missing: { kind: 'route', value: 'خط 6' },
  now: Date.parse('2026-12-22T12:00:00Z')
})

test('a writer that throws leaves one countable row in the usage log, and the answer is untouched', async () => {
  const logged = []
  const warned = []
  const result = await fileMissingSuggestion({
    filed,
    base: 'https://fs.test/projects/p/databases/(default)/documents',
    fsHeaders: {},
    patch: async () => { throw new Error('PERMISSION_DENIED') },
    log: async entry => { logged.push(entry) },
    warn: (...args) => { warned.push(args.join(' ')) },
    now: () => '2026-12-22T12:00:01.000Z'
  })
  assert.equal(result.written, false)
  assert.match(result.error, /PERMISSION_DENIED/)
  assert.equal(logged.length, 1, 'exactly one log row per refused write')
  assert.equal(logged[0].reason, FILING_FAILURE_REASON)
  assert.equal(logged[0].suggestionId, filed.id)
  assert.equal(logged[0].missingKind, 'route')
  assert.equal(logged[0].ts, '2026-12-22T12:00:01.000Z')
  assert.equal(logged[0].ok, false)
  assert.equal(warned.length, 1, 'the operator also sees it in the function log')
})

test('question -> a row with via:ai -> a reviewer decision on that row', async () => {
  let written = null
  const filedResult = await fileMissingSuggestion({
    filed,
    base: 'https://fs.test/projects/p/databases/(default)/documents',
    fsHeaders: {},
    patch: async (_base, _path, doc) => { written = doc },
    log: async () => {}
  })
  assert.equal(filedResult.written, true)
  assert.equal(written.via, 'ai')
  assert.equal(written.status, 'pending')
  assert.equal(written.type, 'missing')
  assert.equal(written.target.kind, 'route')
  assert.equal(written.target.label, 'خط 6')

  const { fields } = partialUpdateWrite('x', written).update
  let committed = null
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, options = {}) => {
    if (String(url).endsWith(':commit')) {
      committed = JSON.parse(options.body)
      return { ok: true, status: 200, json: async () => ({}) }
    }
    return { ok: true, status: 200, json: async () => ({ updateTime: 'T1', fields }) }
  }
  try {
    const decision = await reviewSuggestion({
      base: 'https://fs.test/projects/p/databases/(default)/documents',
      path: 'projects/p/databases/(default)/documents',
      headers: {},
      suggestionId: filed.id,
      decision: 'accepted',
      source: 'https://www.cairometro.gov.eg/خطوط',
      staff: { email: 'reviewer@rafeeq.app' },
      now: '2026-12-22T12:05:00.000Z'
    })
    assert.equal(decision.status, 200, JSON.stringify(decision))
  } finally {
    globalThis.fetch = realFetch
  }
  assert.ok(committed, 'the decision must be one commit')
  const rowWrite = committed.writes.find(w => String(w.update?.name || '').endsWith('/suggestions/' + filed.id))
  assert.ok(rowWrite, 'the decision writes the row it reviewed')
  assert.equal(rowWrite.update.fields.status.stringValue, 'accepted')
  assert.equal(rowWrite.update.fields.review.mapValue.fields.decision.stringValue, 'accepted')
  assert.equal(rowWrite.update.fields.review.mapValue.fields.by.stringValue, 'reviewer@rafeeq.app')
  const audit = committed.writes.find(w => String(w.update?.name || '').includes('/auditLog/'))
  assert.ok(audit, 'and leaves an audit line naming the row and the decision')
  assert.equal(audit.update.fields.action.stringValue, 'suggestion_review')
})
