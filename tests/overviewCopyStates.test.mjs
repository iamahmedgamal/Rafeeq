// Two copy defects the phone-width walk caught on the overview: usage rows showing a bare dash, and the queue
// card repeating the same sentence once per row.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('a usage metric with no number names its state', () => {
  assert.ok(!source.includes('{item.text || fmtNum(item.value)}'), 'no bare dash from an empty metric')
  assert.match(source, /item\.text \? at\(item\.text\) : \(item\.value == null \? at\('لسه'\) : fmtNum\(item\.value\)\)/, 'the cell says it is not read yet')
})

test('the queue card says the shared state once, not once per row', () => {
  assert.match(source, /const queueAllPending = visibleQueue\.length > 0 && visibleQueue\.every/, 'the shared state is computed where the data is resolved')
  // Changed on purpose: the card used to carry a sentence above the list explaining that nothing had been read and
  // that data loads on demand. Each row already says «لسه ما اتقرأش» in its own pill, so the paragraph only repeated
  // the rows and pushed the card down. The card now opens straight into its rows.
  assert.ok(!source.includes('{queueNote && <p className="px-5 pt-3'), 'no paragraph between the card title and its rows')
  // Changed on purpose: the pending marker went from the bare word 'لسه' to the short phrase 'لسه ما اتقرأش' in a dashed
  // pill, so five pending rows read as placeholders rather than as counts. It must stay short, never the whole sentence.
  assert.match(source, /count\?\.value == null \? \(queueAllPending \? at\('لسه ما اتقرأش'\) : at\(sourceMessage\(/, 'a pending row carries a short phrase, not the whole sentence again')
})
