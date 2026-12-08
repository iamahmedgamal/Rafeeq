import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

// A service with no papers shows no «الورق المطلوب» section, so an empty list has to be a declared
// fact rather than an accident: reference (nothing to file) or gap (papers we have not extracted).
// Anything else with an empty list is a silent hole and fails here.
const KINDS = new Set(['reference', 'gap'])

// dg-5dc26a2a is a dead page (404), not a reference and not a papers gap: the fix there is the link,
// and another lane owns that patch. It leaves this list when its row says the page is gone.
const DEAD_PAGE = new Set(['dg-5dc26a2a'])

test('every service with an empty paper list declares why', () => {
  const undeclared = BUILTIN
    .filter(s => (s.docs || []).length === 0 && !KINDS.has(String(s.noDocs || '')) && !DEAD_PAGE.has(s.id))
    .map(s => s.id)
  assert.deepEqual(undeclared, [], 'services with no papers and no noDocs: ' + undeclared.join(', '))
})

test('a service that carries papers does not declare itself empty', () => {
  const wrong = BUILTIN.filter(s => (s.docs || []).length > 0 && s.noDocs).map(s => s.id)
  assert.deepEqual(wrong, [], 'services with papers but a noDocs flag: ' + wrong.join(', '))
})

test('a reference service says in its own words that there is nothing to submit', () => {
  const silent = BUILTIN
    .filter(s => s.noDocs === 'reference')
    .filter(s => !String(s.noDocsLine || '').trim())
    .map(s => s.id)
  // The tariffs share the default sentence; everything else carries its own line.
  const DEFAULT_OK = new Set(['electricity-tariff', 'water-tariff', 'fuel-prices', 'social-insurance-limits'])
  assert.deepEqual(silent.filter(id => !DEFAULT_OK.has(id)), [], 'reference services with no line: ' + silent.join(', '))
})
