import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The screen opened on the history of the collection and on the exact-lookup box, and the collection itself —
// the reason the screen exists — came third. A first-time admin landed on the history of records they had not
// seen yet. The records card comes first now, and the two tools follow it.
const source = readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')

test('the records card comes before its history and the lookup box', () => {
  const card = source.indexOf('<Card title={label}')
  const history = source.lastIndexOf('<TransportHistory')
  const lookup = source.lastIndexOf('<CatalogExactLookup')
  assert.ok(card > 0 && history > 0 && lookup > 0, 'all three blocks are present')
  assert.ok(card < history, `records card (${card}) comes before the history block (${history})`)
  assert.ok(card < lookup, `records card (${card}) comes before the lookup box (${lookup})`)
})
