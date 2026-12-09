// The desk printed "تحتاج رد (2)" while the same screen said "المطابق 1": the chips counted state,
// the list counted the filtered array, and a ticket held twice in state made the two disagree.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ticketCounts, uniqueTickets } from '../src/admin/ticketCounts.js'

const ticket = (id, status, ts = { seconds: 1 }) => ({ id, status, ts, text: id })

test('a ticket held twice in state counts once', () => {
  const rows = [ticket('a', 'open'), ticket('a', 'open'), ticket('b', 'answered'), ticket('c', 'closed')]
  const counts = ticketCounts(rows)
  assert.equal(counts.total, 3)
  assert.equal(counts.open, 1)
  assert.equal(counts.answered, 1)
  assert.equal(counts.closed, 1)
  assert.equal(counts.open + counts.answered + counts.closed, counts.total)
  assert.equal(uniqueTickets(rows).length, 3)
})

test('a row without an id cannot inflate the counters', () => {
  const counts = ticketCounts([{ status: 'open' }, { status: 'open' }, ticket('a', 'open')])
  assert.equal(counts.total, 1)
  assert.equal(counts.open, 1)
})

test('the loaded line and the chips read the same deduplicated rows', () => {
  const source = readFileSync(new URL('../src/AdminDesk.jsx', import.meta.url), 'utf8')
  // The state holds the raw pages; the screen renames the deduplicated array to `rows`, so every reader below
  // (chips, count sentence, list, open ticket, history) draws from the same array.
  assert.match(source, /const rows\s*=\s*uniqueTickets\(rawRows\)/)
  assert.match(source, /const cnt\s*=\s*k\s*=>\s*rows\.filter/)
  assert.match(source, /const list\s*=\s*rows\.filter/)
  assert.match(source, /const datedCount\s*=\s*rows\.filter/)
})
