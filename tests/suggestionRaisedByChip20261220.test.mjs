// 20 Dec 2026 (Ahmed): a reviewer has to see who raised a row. An assistant filing something it read in a search is not
// the same evidence as a person who was there, and the queue showed both identically. The row now carries a chip that
// says which, in a different colour for each, so the difference survives a glance.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { missingSuggestion } from '../src/utils/suggestions.js'

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
const panel = read('src/admin/AdminSuggestions.jsx')
const dictionary = read('src/admin/adminI18nFaresSuggestions.js')

test('the queue row says whether the assistant or a person raised it', () => {
  assert.match(panel, /row\.via === 'ai'/, 'the row reads the field the server writes')
  assert.match(panel, /data-testid="raised-by-ai"/)
  assert.match(panel, /data-testid="raised-by-user"/)
  assert.match(panel, /at\('من الـAI'\)/)
  assert.match(panel, /at\('من مستخدم'\)/)
})

test('the two chips do not look the same', () => {
  const ai = panel.slice(panel.indexOf('raised-by-ai'), panel.indexOf('raised-by-user'))
  const user = panel.slice(panel.indexOf('raised-by-user'), panel.indexOf('raised-by-user') + 260)
  assert.match(ai, /violet/, 'the assistant chip carries its own colour')
  assert.doesNotMatch(user, /violet/, 'and the person chip does not borrow it')
})

test('both labels have English, so the dashboard is not half translated', () => {
  assert.match(dictionary, /'من الـAI': 'From the AI'/)
  assert.match(dictionary, /'من مستخدم': 'From a user'/)
})

test('the server files an assistant row with the field the chip reads', () => {
  const filed = missingSuggestion({
    uid: 'u1', question: 'فيه خط ميكروباص من المهندسين للمعادي؟', answer: 'مش لاقي',
    searched: 'بيانات المواصلات', missing: { kind: 'route', value: 'المهندسين ← المعادي' }, now: Date.parse('2026-12-20T10:00:00Z')
  })
  assert.ok(filed)
  assert.equal(filed.doc.via, 'ai')
  assert.equal(filed.doc.status, 'pending')
})
