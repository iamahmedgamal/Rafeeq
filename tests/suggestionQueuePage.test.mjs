import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  SUGGESTION_PAGE_SIZE, LEGACY_SUGGESTIONS, suggestionPagePlan, legacySuggestion,
  visibleSuggestionRows, mergeSuggestionPages,
} from '../src/utils/suggestionQueuePage.js'

const row = (id, status, type = 'edit', target = 'same-service') => ({
  source: 'suggestion', id, kind: type, status: status || 'pending', at: Number(id.replace(/\D/g, '')) || 0,
  row: { id, ...(status === undefined ? {} : { status }), type, target: { kind: 'service', id: target }, uid: id },
})
const page = (rows, spec) => rows
  .filter(r => spec.status === null || r.row.status === spec.status)
  .sort((a, b) => a.id.localeCompare(b.id))
  .filter(r => !spec.cursor || r.id > spec.cursor)
  .slice(0, spec.limit)

test('pending older than first unfiltered 50 arrives before cap', () => {
  const newer = Array.from({ length: 50 }, (_, i) => row('recent' + (100 + i), 'accepted'))
  const old = row('old1', 'pending')
  const dataset = [...newer, old]
  assert.equal(dataset.slice(0, 50).filter(r => r.status === 'pending').length, 0)
  const plan = suggestionPagePlan('pending')
  const suggestions = plan.find(p => p.source === 'suggestion')
  assert.equal(suggestions.status, 'pending')
  assert.equal(suggestions.limit, SUGGESTION_PAGE_SIZE)
  assert.deepEqual(page(dataset, suggestions).map(r => r.id), ['old1'])
  assert.deepEqual(plan.map(x => x.collection), ['suggestions', 'barcodeMisses'])
  assert.equal(suggestionPagePlan('accepted').length, 1)
})
test('more than 50 pending and the other-kind empty view: next cursor finds remaining rows', () => {
  const dataset = Array.from({ length: 50 }, (_, i) => row('a' + String(i).padStart(2, '0'), 'pending', 'edit'))
  dataset.push(row('z50', 'pending', 'error'))
  const firstPlan = suggestionPagePlan('pending')[0]
  const first = page(dataset, firstPlan)
  assert.equal(first.length, 50)
  assert.equal(visibleSuggestionRows(first, 'pending', 'error').length, 0)
  assert.equal(visibleSuggestionRows(first, 'pending', 'all').length, 50)
  const nextPlan = suggestionPagePlan('pending', {
    suggestion: { more: true, last: first.at(-1).id }, barcode: { more: false },
  })
  assert.equal(nextPlan.length, 1)
  assert.deepEqual(page(dataset, nextPlan[0]).map(r => r.id), ['z50'])
  assert.equal(visibleSuggestionRows(mergeSuggestionPages(first, page(dataset, nextPlan[0])), 'pending', 'error').length, 1)
})
test('missing/empty status stays separately reachable without an unbounded scan', () => {
  const dataset = Array.from({ length: 50 }, (_, i) => row('a' + String(i).padStart(2, '0'), 'accepted'))
  dataset.push(row('z-missing', undefined), row('z-empty', ''))
  assert.equal(legacySuggestion(dataset.at(-1).row), true)
  assert.equal(legacySuggestion(dataset.at(-2).row), true)
  assert.equal(suggestionPagePlan(LEGACY_SUGGESTIONS)[0].status, null)
  assert.equal(suggestionPagePlan(LEGACY_SUGGESTIONS)[0].limit, 50)
  const spec = suggestionPagePlan(LEGACY_SUGGESTIONS, { suggestion: { more: true, last: 'a49' } })[0]
  const found = page(dataset, spec).filter(r => legacySuggestion(r.row))
  assert.equal(visibleSuggestionRows(found, LEGACY_SUGGESTIONS, 'all').length, 2)
})
test('dedupe page cursor overlap, but distinct submissions never hide behind group representative', () => {
  const one = row('a1', 'pending'), two = row('a2', 'pending')
  const merged = mergeSuggestionPages([one], [one, two])
  assert.equal(merged.length, 2)
  assert.equal(merged[0].same, 2)
  assert.equal(merged[1].samePeople, 2)
  const updated = mergeSuggestionPages([], merged.map(r => r.id === 'a1' ? { ...r, status: 'accepted', row: { ...r.row, status: 'accepted' } } : r))
  assert.equal(visibleSuggestionRows(updated, 'pending', 'all').length, 1)
  assert.equal(visibleSuggestionRows(updated, 'pending', 'all')[0].id, 'a2')
})
test('dashboard wires equality before cap and explicit cursors, honest filtered-empty text', () => {
  const s = fs.readFileSync(new URL('../src/admin/AdminSuggestions.jsx', import.meta.url), 'utf8')
  assert.ok(s.indexOf("where('status', '==', item.status)") < s.indexOf('limit(item.limit)'))
  assert.match(s, /orderBy\(documentId\(\)\)/)
  assert.match(s, /startAfter\(item.cursor\)/)
  assert.match(s, /load\(\{ append: true \}\)/)
  assert.doesNotMatch(s, /onSnapshot\(/)
  assert.match(s, /ممكن تكون فيه صفوف في صفحات تانية/)
  assert.match(s, /سجلات قديمة بدون حالة/)
  assert.doesNotMatch(s, /مفيش اقتراحات مستنية/)
})
