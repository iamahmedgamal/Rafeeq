import { fileURLToPath as nativeFilePath } from 'node:url'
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
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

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

test('a fare row prints the price and no day or source beside it', async () => {
  const [read, doc] = await renderFares([readRow, documentRow])
  assert.match(read, /30/, 'the price still prints')
  assert.ok(!/اتقرأت/.test(read), 'no read day is printed on the row')
  assert.ok(!/الوثيقة بتاريخ/.test(read), 'no document date is printed on the row')
  assert.ok(!/bus-fare-document-date/.test(read), 'the document-date slot is gone from the row')
  assert.ok(!/المصدر/.test(read), 'no source link is printed on the row')
  assert.ok(!/8 ديسمبر 2026/.test(read) && !/12 مارس 2026/.test(doc), 'no day at all is printed on the row')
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

test('a reviewed fare prints its price and no review day', async () => {
  const [review] = await renderFares([reviewedRow])
  assert.match(review, /30/)
  assert.ok(!/مراجعة/.test(review), 'no review day is printed on the row')
  assert.ok(!/8 ديسمبر 2026/.test(review), 'no day is printed on the row')
})

test('the document stamp is not printed on the row either', async () => {
  const [stampRead] = await renderFares([{ ...base, source: stamped, sourceDocumentDate: '', readAt: '2026-12-08' }])
  assert.ok(!/bus-fare-document-date/.test(stampRead), 'the document stamp is gone from the row')
  assert.ok(!/الوثيقة آخر تحديث/.test(stampRead), 'no document stamp is printed on the row')
})

test('the document day is printed nowhere on the row', async () => {
  const [stampDoc] = await renderFares([{ ...base, source: stamped, sourceDocumentDate: '2026-03-12', readAt: '' }])
  assert.equal((stampDoc.match(/12 مارس 2026/g) || []).length, 0, 'the document day is not printed on the row')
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
