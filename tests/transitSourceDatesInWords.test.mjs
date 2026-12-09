import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDate } from '../src/utils/dateFormat.js'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// A date the reader sees is written in words, the same formatter the hero uses. The data keeps machine dates;
// only the printing changes, so a source document's own day stays exact.
test('a machine date and a typed day both print in words', () => {
  assert.equal(arDate('2025-10-20'), '20 أكتوبر 2025')
  assert.equal(arDate('20/10/2025'), '20 أكتوبر 2025', 'a day typed as dd/mm/yyyy reads the same')
  assert.equal(arDate(''), '')
})

test('the terminals card prints its document dates in words, never as a machine date', () => {
  const src = read('src/components/CairoTerminalsCard.jsx')
  assert.match(src, /\{arDate\(CTA_TERMINALS_PRINTED\)\}/, 'the printed day is formatted')
  assert.match(src, /\{wordsRange\(TFC_FEED_PERIOD\)\}/, 'the feed range is formatted end by end')
  assert.doesNotMatch(src, /\{CTA_TERMINALS_PRINTED\}/, 'no raw machine date reaches the page')
  assert.doesNotMatch(src, /\{TFC_FEED_PERIOD\}/, 'no raw machine range reaches the page')
})

test('the bus row prints no day at all, and the days the data carries are still kept', () => {
  const src = read('src/components/BusRowParts.jsx')
  assert.doesNotMatch(src, /dmy\(/, 'no day is printed as numbers in this row')
  // The document date and the read day left the row with the source line (Ahmed, 9 Dec). The data still carries
  // both fields, and the sources page prints them in words.
  assert.doesNotMatch(src, /arDate\(row\.sourceDocumentDate\)/, 'the document date is no longer printed on the row')
  assert.doesNotMatch(src, /arDate\(row\.readAt\)/, 'the read day is no longer printed on the row')
  const list = read('src/utils/transitSourceList.js')
  assert.match(list, /read: iso\(/, 'the reading day still travels in the data the sources page reads')
})
