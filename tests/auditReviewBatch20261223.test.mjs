// A review of the dashboard and the backend arrived as a patch built on an older main. Each finding was checked
// against the code as it stands: what was real is fixed here, and each fix is held by a test that fails on the old
// behaviour. The two findings that were not real, or that would break something, are recorded in the report.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stopDecisionRefusal } from '../api/transit.js'
import { tipsRunAnswer } from '../api/ai.js'
import { addedMentionHandles } from '../api/community.js'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const transitApi = read('api/transit.js')
const transitScreen = read('src/AdminTransit.jsx')
const aiApi = read('api/ai.js')
const communityApi = read('api/community.js')

test('a stop suggestion is closed once, and the refusal says which refusal it is', () => {
  assert.equal(stopDecisionRefusal('unconfirmed'), null, 'an open suggestion is closed')
  assert.equal(stopDecisionRefusal(undefined), null, 'a row with no status field is still an open suggestion')
  const decided = stopDecisionRefusal('reviewed')
  assert.equal(decided.status, 409)
  assert.equal(decided.code, 'stop_already_decided', 'the second reviewer is told it is already closed, not that they won')
  assert.equal(stopDecisionRefusal('rejected').code, 'stop_already_decided', 'and a rejected one is just as closed')
})

test('the decision is one commit: the stop and its audit row land together', () => {
  assert.match(transitApi, /if \(action === 'decide_stop'\)/, 'the API owns the decision')
  assert.match(transitApi, /requireStaff\(req, 'catalog'\)/, 'and it needs the catalog permission')
  assert.match(transitApi, /:commit/, 'the two writes go in one commit')
  assert.match(transitApi, /auditLog\/\$\{auditId\}/, 'one of them is the audit row')
  assert.match(transitApi, /action: toFsValue\('transit_stop_decide'\)/, 'and it says what happened')
  // 23 Dec 2026 (main's decision): the hole is closed the same day, not described and left open. The rule no longer
  // lets a staff client write the status at all, so the API above is the only path a decision can take.
  const rules = read('firestore.rules')
  const block = rules.slice(rules.indexOf('match /transitStops/{sid}'), rules.indexOf('match /transitVotes'))
  assert.match(block, /allow update: if false/, 'a client cannot write a stop decision')
  assert.equal(/allow update: if can\('catalog'\)/.test(block), false, 'the old client write is gone, not narrowed')
  assert.match(block, /allow delete: if false/, 'and a client cannot delete one either')
  assert.equal(/allow delete: if can\('catalog'\)/.test(block), false, 'the delete permission is gone, not narrowed')
})

test('the panel goes through the API and no longer writes the stop itself', () => {
  assert.equal(/updateDoc\(doc\(db, 'transitStops'/.test(transitScreen), false, 'no direct client write is left')
  assert.match(transitScreen, /action: 'decide_stop'/)
  assert.equal(/expected: \{ status: row/.test(transitScreen), false, 'the panel no longer claims a conflict check the server settles')
})

test('a tip run that saved nothing, or that could not be logged, answers 503 with its counts', () => {
  assert.equal(tipsRunAnswer(0, 3, true).status, 503, 'nothing saved is not a success with a smaller number')
  assert.deepEqual(tipsRunAnswer(0, 3, true).body, { ok: false, error: 'tips_not_saved', code: 'tips_not_saved', saved: 0, failed: 3, audited: true })
  const unaudited = tipsRunAnswer(2, 1, false)
  assert.equal(unaudited.status, 503, 'a run that could not record itself is not documented')
  assert.equal(unaudited.body.saved, 2, 'and it still says how many landed')
  assert.equal(tipsRunAnswer(2, 1, true).status, 200)
  assert.equal(/aiNotificationBank[\s\S]{0,400}?\}\)\.catch\(\(\) => \{\}\)/.test(aiApi), false, 'no empty catch around the tip write')
})

test('opening a member conversation without a record of it is refused', () => {
  assert.match(aiApi, /error: 'audit_unavailable', code: 'audit_unavailable'/, 'the read is blocked, and the refusal says why')
  assert.equal(/ai_conversation_read[\s\S]{0,300}?\}\)\.catch\(\(\) => \{\}\)\n\s*return res\.status\(200\)/.test(aiApi), false, 'the old fail-open path is gone')
})

test('a comment on the post is a comment, and only a reply to a comment is a reply', () => {
  assert.equal((communityApi.match(/'community_comment', commentId/g) || []).length, 1, 'the post comment carries its own type')
  assert.equal((communityApi.match(/'community_reply', commentId/g) || []).length, 1, 'and the reply path keeps its type')
})

test('an edit tells only the handles it added', () => {
  assert.deepEqual(addedMentionHandles('شكراً @mina', 'شكراً @mina و@hoda'), ['hoda'])
  assert.deepEqual(addedMentionHandles('@mina @hoda', '@mina @hoda'), [], 'an unchanged mention is not a second notice')
  assert.deepEqual(addedMentionHandles('', '@hoda @hoda'), ['hoda'], 'and one person is told once')
})

test('the dashboard fixes: contrast, a cleared timer, and empty states that are about the read', () => {
  const promos = read('src/AdminPromos.jsx')
  // 23 Dec 2026: this counted opacity-40/50, so it broke the moment a later pass moved the fade to 70% - a count of a
  // colour is not the rule. The rule is that a disabled action says it is not clickable and shows a disabled state,
  // and that the half-faded look never comes back. No opacity number is pinned here.
  assert.equal(/disabled:opacity-(?:40|50)\b/.test(promos), false, 'no disabled action is faded to half its colour again')
  assert.ok((promos.match(/disabled:cursor-not-allowed/g) || []).length >= 5, 'every disabled action carries the cursor that says so')
  assert.match(promos, /disabled:text-slate-400/, 'and a disabled label is still readable')
  assert.match(promos, /disabled:text-slate-400/, 'a disabled action reads as text, not as a missing one')
  const health = read('src/AdminHealth.jsx')
  assert.match(health, /AbortSignal\.timeout/, 'a timeout no longer leaves a timer per click')
  assert.match(health, /clearTimeout\(t\)/, 'and the fallback clears its own')
  assert.match(health, /text-start/, 'the disclosure arrow follows the reading direction')
  assert.equal(/السجلات المؤرخة'\)\+' — '/.test(health), false, 'the empty state no longer prints two labels glued together')
  assert.match(health, /مفيش عمليات مؤرخة في القراءة دي/)
  assert.match(read('src/AdminRadar.jsx'), /مفيش سجلات غير مصنّفة في القراءة الحالية/)
  const cards = read('src/admin/AdminCardsStudio.jsx')
  assert.match(cards, /\}catch\(err\)\{setReviewError\(failureText\(err, lang,/, 'a failed save shows a translated sentence instead of vanishing')
  const timeline = read('src/admin/ActivityTimeline.jsx')
  assert.equal(/import \{[^}]*\bEye\b/.test(timeline), false, 'the unused import is gone')
  assert.match(timeline, /key=\{e\.id \|\|/, 'the list key does not move when the order does')
  const coverage = read('src/admin/AdminCoverage.jsx')
  assert.equal(/opacity-(75|80)/.test(coverage), false, 'a badge does not fade its own text')
  assert.match(read('src/admin/AdminCairoBusFares.jsx'), /space-y-1 ps-5/, 'the list indent is logical, not physical')
})
