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

test('the bus row prints its days in words', () => {
  const src = read('src/components/BusRowParts.jsx')
  assert.doesNotMatch(src, /dmy\(/, 'no day is printed as numbers in this row')
  assert.match(src, /arDate\(row\.sourceDocumentDate\)/)
  assert.match(src, /arDate\(row\.readAt\)/)
})
