import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { fareDisplay, fareDocumentDate, fareDate } from '../src/utils/fareDisplay.js'
import { PUBLIC_BUSES } from '../src/data/transit.js'
const require = createRequire(import.meta.url)
const root = path.resolve(new URL('..', import.meta.url).pathname)

// A fare read from a published page has a day, and that day is the day we opened the page. A fare read from a
// document that prints its own issue date has a day too, and that day is the document's. The two days travel in
// the same field and print in the same slot, so the slot has to say which one it is: a read day printed bare under
// a price reads as the document's own date, which is a claim about the document that nobody made.
const base = {
  no: 'نقل جماعي 30',
  type: 'نقل جماعي',
  route: 'أ – ب',
  from: 'أ',
  to: 'ب',
  fare: '30 ج.م',
  source: 'https://www.cairo.gov.eg/media/fares-2027.pdf',
}
// Same row, same price, same source. Only the date it carries differs.
const readRow = { ...base, sourceDocumentDate: '', readAt: '2026-12-08' }
const documentRow = { ...base, sourceDocumentDate: '2026-03-12', readAt: '2026-12-08' }
const reviewedRow = { ...base, sourceDocumentDate: '', readAt: '', fareVerifiedAt: '2026-12-08' }
// The one source whose document prints its own last-update line, so both days print beside each other.
const stamped = 'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf'

async function renderFares(rows) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bus-fare-date-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import {BusFare} from './src/components/BusRowParts.jsx';const rows=${JSON.stringify(rows)};
export const htmls=rows.map((r,i)=>render(<BusFare key={i} row={r}/>));`
  const out = path.join(dir, 'fares.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out })
  return require(out).htmls
}

test('the same row prints a read day as a read day and a document date as the document date', async () => {
  const [read, doc] = await renderFares([readRow, documentRow])

  assert.match(read, /اتقرأت/, 'a fare read from a page says its day is the day we read it')
  // Decision, 9 Dec: every day a reader sees is written in words, the same formatter the hero uses. The day
  // still says which day it is; only the shape changed, so the test holds the words rather than being dropped.
  assert.match(read, /8 ديسمبر 2026/, 'the read day prints in words')
  assert.ok(!/الوثيقة بتاريخ/.test(read), 'a read day never claims to be the document date')
  assert.ok(!/bus-fare-document-date/.test(read), 'a read day never fills the document-date slot')

  assert.match(doc, /الوثيقة بتاريخ/, 'a document date says it is the document date')
  assert.match(doc, /12 مارس 2026/, 'the document date prints in words')
  assert.ok(!/اتقرأت/.test(doc), 'a document date is never labelled as a day we read the page')
})

test('the kind of day is decided where the day is chosen, not by the field it travels in', () => {
  assert.deepEqual(fareDate(readRow), { date: '2026-12-08', kind: 'read' })
  assert.deepEqual(fareDate(documentRow), { date: '2026-03-12', kind: 'document' })
  assert.deepEqual(fareDate({ ...base, sourceDocumentDate: '', readAt: '' }), { date: '', kind: '' })
  assert.equal(fareDisplay(readRow).dateKind, 'read')
  assert.equal(fareDisplay(documentRow).dateKind, 'document')
  assert.equal(fareDisplay(reviewedRow).dateKind, 'review')
  // The day itself is unchanged for the callers that only ask whether a fare has one.
  assert.equal(fareDisplay(readRow).date, '2026-12-08')
  assert.equal(fareDocumentDate(readRow), '2026-12-08')
})

test('a reviewed fare prints its review day as a review, never as the document date', async () => {
  const [review] = await renderFares([reviewedRow])
  assert.match(review, /مراجعة/)
  assert.match(review, /8 ديسمبر 2026/)
  assert.ok(!/اتقرأت/.test(review), 'a review is not a read')
  assert.ok(!/الوثيقة بتاريخ/.test(review), 'a review day is not the document date')
})

test('when the document prints its own last-update line, the read day still says it is a read day', async () => {
  const [stampRead] = await renderFares([{ ...base, source: stamped, sourceDocumentDate: '', readAt: '2026-12-08' }])
  assert.match(stampRead, /bus-fare-document-date/)
  assert.match(stampRead, /اتقرأت/)
  assert.match(stampRead, /8 ديسمبر 2026/)
})

test('the same document day is not printed twice, once as the stamp and once as a bare date', async () => {
  const [stampDoc] = await renderFares([{ ...base, source: stamped, sourceDocumentDate: '2026-03-12', readAt: '' }])
  assert.match(stampDoc, /الوثيقة آخر تحديث/)
  // The day now prints in words on both the stamp and the date slot, so "not printed twice" is counted rather
  // than matched against one shape: the document day appears exactly once in the row.
  assert.equal((stampDoc.match(/12 مارس 2026/g) || []).length, 1, 'the stamp already carries the document day')
  assert.ok(!/اتقرأت/.test(stampDoc), 'the document day is never labelled as a read day')
})

// The renderer prints a label from the table above and then the day. A day whose kind is not in that table prints
// bare under the price, which is the one thing this whole file exists to stop. No current path produces one, so
// this pins the shape rather than a bug: every printed day carries a kind the renderer can name.
test('a printed day always carries a kind the renderer can name', () => {
  const parts = fs.readFileSync(new URL('../src/components/BusRowParts.jsx', import.meta.url), 'utf8')
  const at = parts.indexOf('FARE_DATE_LABEL = {')
  assert.ok(at > 0, 'the label table is still in the row component')
  const table = parts.slice(at, parts.indexOf('}', at))
  const labels = [...table.matchAll(/([A-Za-z_]+)\s*:/g)].map(m => m[1])
  assert.ok(labels.length >= 3, 'the label table still names document, read and review: ' + labels)
  const rows = [...PUBLIC_BUSES, readRow, documentRow, reviewedRow, { ...base, sourceDocumentDate: '', readAt: '', fareVerifiedAt: '' }]
  for (const row of rows) {
    const fare = fareDisplay(row)
    if (!fare.date) continue
    assert.ok(labels.includes(fare.dateKind), `${row.no || row.fare}: a day with no label reads as the document's own date (kind=${JSON.stringify(fare.dateKind)})`)
  }
})
