// 27 Dec 2026 (main): the suggestions list read the oldest fifty and sorted on the phone, so a person with more than
// fifty saw the beginning of their history and never the answer they were waiting for. The order is Firestore's now,
// on the composite index suggestions (uid ASC, createdAt DESC), and a row whose timestamp is an old ISO string still
// lands in the right place instead of at the top.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { suggestionCreatedAtMs } from '../src/utils/suggestions.js'

const source = readFileSync(new URL('../src/components/MySuggestions.jsx', import.meta.url), 'utf8')

test('the query asks Firestore for the newest first', () => {
  assert.match(source, /orderBy\('createdAt',\s*'desc'\)/, 'the list has no descending order on createdAt')
  assert.match(source, /where\('uid',\s*'==',\s*uid\)/, 'the read is still scoped to the owner')
  assert.match(source, /limit\(50\)/, 'the page size is unchanged')
})

test('a timestamp, an old ISO string and epoch milliseconds all sort the same way', () => {
  const at = (iso) => ({ createdAt: { toDate: () => new Date(iso) } })
  assert.equal(suggestionCreatedAtMs(at('2026-12-27T10:00:00Z')), Date.parse('2026-12-27T10:00:00Z'))
  assert.equal(suggestionCreatedAtMs({ createdAt: '2026-12-27T10:00:00.000Z' }), Date.parse('2026-12-27T10:00:00Z'))
  assert.equal(suggestionCreatedAtMs({ createdAt: 1766832000000 }), 1766832000000)
  assert.equal(suggestionCreatedAtMs({ createdAt: { seconds: 1766832000 } }), 1766832000000)
})

test('a row with no readable timestamp sorts last, never first', () => {
  assert.equal(suggestionCreatedAtMs({}), 0)
  assert.equal(suggestionCreatedAtMs({ createdAt: 'not a date' }), 0)
  assert.equal(suggestionCreatedAtMs(null), 0)
  const rows = [{ createdAt: 'not a date' }, { createdAt: '2026-12-27T10:00:00.000Z' }]
  assert.deepEqual(rows.slice().sort((a, b) => suggestionCreatedAtMs(b) - suggestionCreatedAtMs(a))[0], rows[1])
})
