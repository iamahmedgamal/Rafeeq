// Two copy defects the phone-width walk caught on the overview: usage rows showing a bare dash, and the queue
// card repeating the same sentence once per row.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('a usage metric with no number names its state', () => {
  assert.ok(!source.includes('{item.text || fmtNum(item.value)}'), 'no bare dash from an empty metric')
  assert.match(source, /item\.value == null \? 'مش متاح' : fmtNum\(item\.value\)/, 'the cell says it is unavailable')
})

test('the queue card says the shared state once, not once per row', () => {
  assert.match(source, /const queueAllPending = visibleQueue\.length > 0 && visibleQueue\.every/, 'the shared state is computed where the data is resolved')
  assert.match(source, /\{queueNote && <p className="px-5 pt-3/, 'and printed once above the list')
  assert.match(source, /count\?\.value == null \? \(queueAllPending \? 'لسه' : sourceMessage/, 'a pending row carries a short word, not the whole sentence again')
})
