import test from 'node:test'
import assert from 'node:assert/strict'
import { METRO_LINES } from '../src/data/transit.js'
import { routeIndexRows } from '../server/_routeIndex.js'

// The metro rows in the route index used to carry an empty source: METRO_LINES states its provenance as
// `officialSource`, and the index read `source` only. A row with no source is a row the assistant cannot
// attribute, so the rule is: every metro row has an https source (main, 21 Dec).
test('every metro row in the route index carries its official source', () => {
  const rows = routeIndexRows().filter(r => r.kind === 'مترو')
  assert.ok(rows.length > 0, 'the index must hold metro rows')
  for (const row of rows) {
    assert.match(row.source, /^https?:\/\//, `${row.text} has no source`)
  }
  for (const line of Object.values(METRO_LINES)) {
    assert.ok(line.officialSource || line.source, 'a metro line states no source at all')
  }
})
