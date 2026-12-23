// Issue #97 told everyone that 2026-12-24 was not published while the index carried it and the site served it: the body
// was written from the failure, not from the index. The note now reads the index and says what it holds (23 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { failureNote } from '../scripts/transport-failure-note.mjs'

const index = (buses, trains, read = '2026-12-23T02:56:45.721Z') => ({
  meta: { readFinishedAt: read },
  buses: { dates: buses },
  trains: { dates: trains }
})

test('a day the index already carries is reported as published, not as lost', () => {
  const note = failureNote({ day: '2026-12-24', index: index(['2026-12-23', '2026-12-24'], ['2026-12-23', '2026-12-24']), runUrl: 'https://example.test/run/1' })
  assert.match(note, /2026-12-24 is already in the published index/)
  assert.match(note, /last read finished 2026-12-23T02:56:45\.721Z/)
  assert.match(note, /No day is missing/)
  assert.match(note, /index state for that day: published/)
  assert.doesNotMatch(note, /was not published|still carries the previous snapshot/)
})

test('a day the index does not carry says so, and says what the site is still serving', () => {
  const note = failureNote({ day: '2026-12-25', index: index(['2026-12-23'], ['2026-12-23']), runUrl: 'https://example.test/run/2' })
  assert.match(note, /2026-12-25 is not in the published index/)
  assert.match(note, /still carries the previous snapshot/)
  assert.match(note, /index state for that day: missing/)
})

test('half a day is named as half, with the side that is missing', () => {
  const note = failureNote({ day: '2026-12-24', index: index(['2026-12-24'], ['2026-12-23']) })
  assert.match(note, /only half published: buses are in the index, trains are not/)
  assert.match(note, /index state for that day: partial/)
})

test('an unreadable index is not reported as a lost day', () => {
  const note = failureNote({ day: '2026-12-24', index: null })
  assert.match(note, /is not in the published index \(last read finished at an unrecorded time\)/)
  assert.match(note, /index state for that day: missing/)
})
