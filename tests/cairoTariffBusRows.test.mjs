// 149 printed lines of the transport authority lived in the bundle and reached no screen. These tests hold the two
// things that make showing them safe: every row carries the document it was read from and a date, and the dashboard
// can replace one line's fare without the others losing theirs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CAIRO_BUS_TARIFF_LINES } from '../src/data/cairoBusTariffLines.js'
import { cairoTariffBusRows } from '../src/utils/cairoTariffBuses.js'
import { fareDisplay } from '../src/utils/fareDisplay.js'

const DAY = /^\d{4}-\d{2}-\d{2}$/

test('every bundled line reaches the picker with its fare, its document and a date', () => {
  const rows = cairoTariffBusRows(null)
  assert.equal(rows.length, CAIRO_BUS_TARIFF_LINES.length)
  assert.ok(rows.length >= 149)
  for (const row of rows) {
    assert.match(row.no, /^هيئة النقل العام /)
    assert.ok(row.from && row.to && row.route)
    assert.match(row.source, /^https:\/\//)
    assert.match(row.sourceDocumentDate, DAY)
    const fare = fareDisplay(row)
    assert.equal(fare.state, 'sourced', row.no)
    assert.match(fare.amount, /\d/)
    assert.equal(fare.source, row.source)
    assert.match(fare.date, DAY)
  }
})

test('a published fare replaces its own line only, and prints the day it was read', () => {
  const bundled = cairoTariffBusRows(null)
  const key = CAIRO_BUS_TARIFF_LINES[0].id
  const published = { table: 'cairoBusTariff', rows: [{ key, fare: '30 ج.م', source: 'https://www.cairo.gov.eg/media/fares-2027.pdf', checkedAt: '2026-12-08' }] }
  const rows = cairoTariffBusRows(published)
  assert.equal(rows.length, bundled.length)
  const changed = rows.find(row => row.no === bundled[0].no)
  const fare = fareDisplay(changed)
  assert.equal(fare.amount, '30 ج.م')
  assert.equal(fare.date, '2026-12-08')
  assert.equal(fare.source, 'https://www.cairo.gov.eg/media/fares-2027.pdf')
  assert.equal(fare.label, 'قراءة')
  const untouched = rows.find(row => row.no === bundled[1].no)
  assert.equal(untouched.fare, bundled[1].fare)
  assert.equal(fareDisplay(untouched).date, bundled[1].sourceDocumentDate)
})

test('a publication the gate refuses leaves every bundled fare standing', () => {
  const bundled = cairoTariffBusRows(null)
  for (const bad of [
    { table: 'cairoBusTariff', rows: [{ key: CAIRO_BUS_TARIFF_LINES[0].id, fare: '30', source: 'http://insecure.example/f.pdf', checkedAt: '2026-12-08' }] },
    { table: 'cairoBusTariff', rows: [{ key: CAIRO_BUS_TARIFF_LINES[0].id, fare: '30', source: 'https://ok.example/f.pdf', checkedAt: '' }] },
    { table: 'notThisTable', rows: [] },
    null,
  ]) {
    const rows = cairoTariffBusRows(bad)
    assert.equal(rows.length, bundled.length)
    assert.equal(rows[0].fare, bundled[0].fare)
    assert.equal(fareDisplay(rows[0]).state, 'sourced')
  }
})

test('a line with no source or no date is left out instead of printed without provenance', () => {
  const bundled = [
    { id: 'k1', lineNo: '7', from: 'أ', to: 'ب', route: 'أ – ب', tariff: '13', sourceUrl: 'https://x.example/d.pdf', sourceDocumentDate: '2026-03-12', reviewedAt: '2026-12-06' },
    { id: 'k2', lineNo: '8', from: 'أ', to: 'ب', route: 'أ – ب', tariff: '13', sourceUrl: 'http://x.example/d.pdf', sourceDocumentDate: '2026-03-12', reviewedAt: '2026-12-06' },
    { id: 'k3', lineNo: '9', from: 'أ', to: 'ب', route: 'أ – ب', tariff: '13', sourceUrl: 'https://x.example/d.pdf', sourceDocumentDate: '', reviewedAt: '' },
    { id: 'k4', lineNo: '10', from: 'أ', to: 'ب', route: 'أ – ب', tariff: '', sourceUrl: 'https://x.example/d.pdf', sourceDocumentDate: '2026-03-12' },
  ]
  assert.deepEqual(cairoTariffBusRows(null, bundled).map(row => row.no), ['هيئة النقل العام 7'])
})

test('the transit screen actually merges those rows into the bus picker', () => {
  const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.match(transit, /\.\.\.cairoTariffBusRows\(publishedCtaFares\)/)
  assert.match(transit, /usePublishedConfig\('cairoBusTariff',normalizeTransitFares\)/)
})

test('the 149 lines print as one short line each, not a wall of cards', () => {
  const rows = cairoTariffBusRows(null)
  assert.ok(rows.every(row => row.compact === true))
  const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.match(transit, /b\.compact\?<CompactBusRow/)
  const parts = readFileSync(new URL('../src/components/BusRowParts.jsx', import.meta.url), 'utf8')
  assert.match(parts, /export function CompactBusRow/)
  // The full printed route still lives behind «التفاصيل». The document line that sat under it is gone: the row
  // prints no source and no date, and the sources page carries both (Ahmed, 9 Dec: no source line on a screen).
  const compact = parts.slice(parts.indexOf('export function CompactBusRow'))
  assert.match(compact, /<details/)
  assert.doesNotMatch(compact, /كما ورد في المستند/)
  assert.doesNotMatch(compact, /مسار في وثيقة مؤرخة/)
})

test('a printed document is read, not reviewed: the row never claims a human review', () => {
  const rows = cairoTariffBusRows(null)
  assert.ok(rows.every(row => !row.reviewedAt && !row.fareVerifiedAt))
  assert.ok(rows.every(row => /^\d{4}-\d{2}-\d{2}$/.test(row.readAt)))
})

// The document date and the read day answer different questions. A published fare's document prints no date we
// know, so its document date stays empty; the read day travels in readAt and prints under its own label. Writing
// the read day into sourceDocumentDate dated the document by the day we opened it.
test('a published fare keeps the document date empty and prints the read day as a read day', () => {
  const key = CAIRO_BUS_TARIFF_LINES[0].id
  const rows = cairoTariffBusRows({ table: 'cairoBusTariff', rows: [{ key, fare: '30 ج.م', source: 'https://www.cairo.gov.eg/media/fares-2027.pdf', checkedAt: '2026-12-08' }] })
  const row = rows[0]
  assert.equal(row.sourceDocumentDate, '', 'the read day must not be written as the document date')
  assert.equal(row.readAt, '2026-12-08')
  assert.equal(fareDisplay(row).date, '2026-12-08', 'the fare still prints a day, and it is the day it was read')
  assert.equal(fareDisplay(row).label, 'قراءة')
  const bundled = cairoTariffBusRows(null)[0]
  assert.equal(bundled.sourceDocumentDate, CAIRO_BUS_TARIFF_LINES[0].sourceDocumentDate, 'a bundled row keeps its document date')
  const parts = readFileSync(new URL('../src/components/BusRowParts.jsx', import.meta.url), 'utf8')
  const compact = parts.slice(parts.indexOf('export function CompactBusRow'))
  assert.doesNotMatch(compact, /اتقرأ/, 'the read day is no longer printed on the row: it is on the sources page')
})
