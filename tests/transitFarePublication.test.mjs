// The first table that moves out of the bundle must not take a fare's provenance with it: every published row
// needs a source and the day that source was read, and a bad publication leaves the bundled table in place.
import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeTransitFares, transitFareRow, TRANSIT_FARE_TABLES } from '../src/utils/transitFarePublication.js'

const good = { key: '2', fare: '25', source: 'https://www.cairo.gov.eg/media/gp4d5aj2/al_nakl_al3am.pdf', checkedAt: '2026-12-06' }
const today = '2026-12-09'

test('a complete table is published as it was read', () => {
  const value = normalizeTransitFares({ table: 'cairoBusTariff', rows: [good] }, today)
  assert.equal(value.table, 'cairoBusTariff')
  assert.equal(value.rows[0].fare, '25')
  assert.equal(value.rows[0].checkedAt, '2026-12-06')
  assert.deepEqual(TRANSIT_FARE_TABLES, ['cairoBusTariff', 'metroTickets'])
})

test('a row without a source, a read date, or with a bad one is refused whole', () => {
  for (const broken of [
    { ...good, source: '' },
    { ...good, source: 'http://example.gov.eg/fares' },
    { ...good, checkedAt: '' },
    { ...good, checkedAt: '2026-02-30' },
    { ...good, checkedAt: '2027-01-01' },
  ]) {
    assert.equal(transitFareRow(broken, today), null, JSON.stringify(broken))
    assert.equal(normalizeTransitFares({ table: 'cairoBusTariff', rows: [good, broken] }, today), null, 'one bad row refuses the table')
  }
})

test('an unknown table, an empty table and a repeated row are refused', () => {
  assert.equal(normalizeTransitFares({ table: 'somethingElse', rows: [good] }, today), null)
  assert.equal(normalizeTransitFares({ table: 'cairoBusTariff', rows: [] }, today), null)
  assert.equal(normalizeTransitFares({ table: 'cairoBusTariff', rows: [good, { ...good }] }, today), null)
})

test('the refused predicate keeps the bundled table when nothing usable arrived', () => {
  assert.equal(normalizeTransitFares.refused({ table: 'cairoBusTariff', rows: [{ ...good, source: '' }] }), true)
  assert.equal(normalizeTransitFares.refused({ table: 'cairoBusTariff', rows: [good] }), false)
  assert.equal(normalizeTransitFares.refused(null), true)
})

test('the server accepts the transit fares kind and validates it with the same rule', async () => {
  const { readFileSync } = await import('node:fs')
  const server = readFileSync(new URL('../server/_publishedSettings.js', import.meta.url), 'utf8')
  assert.match(server, /if \(kind==='transitFares'\) return normalizeTransitFares\(input\)/)
  assert.match(server, /\|\|kind==='transitFares'\)/)
})
