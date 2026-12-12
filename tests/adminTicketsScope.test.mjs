import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

// The attention bar printed «N تذكرة مفتوحة» from the tickets listener, which holds one page of the newest tickets
// (and only after the tickets tab has been opened), while the overview's own tile prints the server count for the
// whole collection. Two numbers, same words, different scopes. The bar now names its scope, the way the payments
// half of the same sentence already did.
test('the attention bar names the scope of the ticket count it prints', () => {
  assert.match(src, /تذكرة مفتوحة من آخر \$\{TICKETS_PAGE\}/)
  assert.doesNotMatch(src, /تذكرة مفتوحة`/)
})

test('the ticket count and the tickets listener page come from one constant', () => {
  assert.match(src, /const TICKETS_PAGE = 150/)
  assert.match(src, /query\(col\('tickets'\),orderBy\('ts','desc'\),limit\(TICKETS_PAGE\)\)/)
  assert.doesNotMatch(src, /limit\(150\)/)
})
