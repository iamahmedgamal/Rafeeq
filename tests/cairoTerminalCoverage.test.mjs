import test from 'node:test'
import assert from 'node:assert/strict'
import { CAIRO_TERMINAL_STATIONS } from '../src/data/cairoTerminalStations.js'
import { CTA_PRINTED_ROUTES, CTA_PRINTED_STOP_INDEX } from '../src/data/ctaPrintedRoutes.js'
import {
  CAIRO_TERMINAL_COVERAGE,
  CAIRO_TERMINAL_COVERAGE_SOURCE,
  CAIRO_TERMINAL_COVERAGE_STATS,
  cairoTerminalCoverage,
  cairoTerminalForPrintedName,
  cairoTerminalsByStatus,
} from '../src/data/cairoTerminalCoverage.js'

const byId = new Map(CTA_PRINTED_ROUTES.map((row) => [row.id, row]))

test('every terminal in the stations file has one entry, and nothing else does', () => {
  assert.equal(CAIRO_TERMINAL_COVERAGE.length, CAIRO_TERMINAL_STATIONS.length)
  assert.deepEqual(CAIRO_TERMINAL_COVERAGE.map((e) => e.id).sort(), CAIRO_TERMINAL_STATIONS.map((t) => t.id).sort())
  assert.deepEqual(CAIRO_TERMINAL_COVERAGE.map((e) => e.seq).sort((a, b) => a - b), CAIRO_TERMINAL_STATIONS.map((t) => t.seq).sort((a, b) => a - b))
  for (const entry of CAIRO_TERMINAL_COVERAGE) {
    assert.ok(['matched', 'candidate', 'unmatched'].includes(entry.status), `${entry.id} has status ${entry.status}`)
  }
  assert.equal(cairoTerminalCoverage('cta_term_999'), null)
})

test('the three statuses partition the terminals and the stats recount them', () => {
  const matched = cairoTerminalsByStatus('matched')
  const candidates = cairoTerminalsByStatus('candidate')
  const unmatched = cairoTerminalsByStatus('unmatched')
  assert.equal(matched.length + candidates.length + unmatched.length, CAIRO_TERMINAL_STATIONS.length)
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.terminals, CAIRO_TERMINAL_STATIONS.length)
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.matched, matched.length)
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.candidates, candidates.length)
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.unmatched, unmatched.length)
  assert.equal(
    CAIRO_TERMINAL_COVERAGE_STATS.matchedExactly
      + CAIRO_TERMINAL_COVERAGE_STATS.matchedBySpelling
      + CAIRO_TERMINAL_COVERAGE_STATS.matchedByArticle,
    matched.length,
  )
})

test('a matched terminal names only printed spellings, and each one is printed', () => {
  const claimed = new Set()
  for (const entry of cairoTerminalsByStatus('matched')) {
    assert.ok(entry.printedForms.length >= 1, `${entry.name} is matched with no printed form`)
    for (const form of entry.printedForms) {
      assert.ok(CTA_PRINTED_STOP_INDEX[form], `${form} is not a printed name`)
      assert.ok(!claimed.has(form), `${form} is claimed by two terminals`)
      claimed.add(form)
      assert.equal(cairoTerminalForPrintedName(form).id, entry.id)
    }
    assert.ok(entry.asRouteEnd >= entry.routeIds.length, `${entry.name} has fewer ends than rows`)
    assert.ok(entry.routeIds.length >= 1, `${entry.name} is matched but ends no row`)
    for (const id of entry.routeIds) {
      const row = byId.get(id)
      assert.ok(row, `${entry.name} points at a row that is not in the read`)
      const ends = [row.segments[0], row.segments[row.segments.length - 1]]
      assert.ok(ends.some((seg) => entry.printedForms.includes(seg)), `${entry.name} does not end ${id}`)
      assert.ok(entry.pages.includes(row.page))
    }
    assert.equal(entry.pages.length, new Set(entry.pages).size)
  }
  assert.equal(claimed.size, CAIRO_TERMINAL_COVERAGE_STATS.printedNamesClaimed)
})

test('a candidate is a candidate and never counts as covered', () => {
  for (const entry of cairoTerminalsByStatus('candidate')) {
    assert.equal(entry.printedForms, undefined, `${entry.name} is a candidate carrying printed forms`)
    assert.equal(entry.asRouteEnd, undefined)
    assert.ok(entry.candidates.length >= 1)
    for (const candidate of entry.candidates) {
      assert.ok(CTA_PRINTED_STOP_INDEX[candidate.printed], `${candidate.printed} is not a printed name`)
      assert.equal(cairoTerminalForPrintedName(candidate.printed), null, `${candidate.printed} must not resolve to a terminal`)
    }
  }
  for (const entry of cairoTerminalsByStatus('unmatched')) {
    assert.equal(entry.printedForms, undefined)
    assert.equal(entry.candidates, undefined)
  }
})

test('the file says where it came from and claims no operation', () => {
  assert.equal(CAIRO_TERMINAL_COVERAGE_SOURCE.currentOperationConfirmed, false)
  assert.match(CAIRO_TERMINAL_COVERAGE_SOURCE.terminalsDocumentUrl, /^https:\/\/www\.cairo\.gov\.eg\//)
  assert.match(CAIRO_TERMINAL_COVERAGE_SOURCE.routesDocumentUrl, /^https:\/\/www\.cairo\.gov\.eg\//)
  assert.match(CAIRO_TERMINAL_COVERAGE_SOURCE.basis, /name join/)
  for (const entry of CAIRO_TERMINAL_COVERAGE) {
    assert.equal(entry.coordinates, undefined)
  }
})
