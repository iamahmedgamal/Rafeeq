import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { missingSuggestion, SEARCHED_KINDS } from '../src/utils/suggestions.js'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// «What it searched» was stored as an Arabic sentence and rendered verbatim, so an English dashboard showed an English
// label with an Arabic body. The server now files a kind beside the sentence and the screen translates the kind.

const filed = extra => missingSuggestion({
  uid: 'uid-1', question: 'خط ٩٩٩٩ بيروح فين؟', answer: 'مش عارف', missing: { kind: 'station', value: 'خط ٩٩٩٩' }, ...extra,
})

test('the server files a kind beside the sentence', () => {
  const noMatch = filed({ searched: 'بيانات الخدمات الموثقة: مفيش أي مطابقة للسؤال', searchedKind: 'no-match' })
  assert.equal(noMatch.doc.payload.searchedKind, 'no-match')
  const matched = filed({ searched: 'بيانات الخدمات الموثقة المطابقة للسؤال (120 حرف) — مفيش فيها الإجابة', searchedKind: 'matched-no-answer' })
  assert.equal(matched.doc.payload.searchedKind, 'matched-no-answer')
})

test('an unknown kind is not stored, so a screen never reads one it cannot render', () => {
  const odd = filed({ searched: 'x', searchedKind: 'something-else' })
  assert.equal(odd.doc.payload.searchedKind, undefined)
  assert.deepEqual([...SEARCHED_KINDS], ['no-match', 'matched-no-answer'])
})

test('the AI endpoint passes the kind it decided', () => {
  const api = fs.readFileSync(new URL('../api/ai.js', import.meta.url), 'utf8')
  assert.match(api, /searchedKind: ctx \? 'matched-no-answer' : 'no-match'/)
})

test('the screen reads the kind first and falls back to the sentence for rows already filed', () => {
  const screen = fs.readFileSync(new URL('../src/admin/AdminSuggestions.jsx', import.meta.url), 'utf8')
  assert.match(screen, /row\.payload\.searchedKind === 'no-match'/)
  assert.match(screen, /row\.payload\.searchedKind === 'matched-no-answer'/)
  assert.match(screen, /at\('اللي اتدار فيه: \{searched\}'/, 'the old rows still render')
})

test('both kinds have English', () => {
  assert.equal(ADMIN_EN['اللي اتدار فيه: بيانات الخدمات الموثقة — مفيش أي مطابقة للسؤال'],
    'What it searched: the verified services data, nothing matched the question')
  assert.equal(ADMIN_EN['اللي اتدار فيه: بيانات الخدمات الموثقة المطابقة للسؤال — مفيش فيها الإجابة'],
    'What it searched: the verified services data that matched the question, the answer was not in it')
})
