import { fileURLToPath as nativeFilePath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { enrSampleDays } from '../src/utils/enrSampleDays.js'

const root = nativeFilePath(new URL('..', import.meta.url))
const src = readFileSync(root + 'src/components/Transit.jsx', 'utf8')

test('the train search is reachable without opening the recorded reads', () => {
  const finder = src.indexOf('<RailJourneyFinder')
  assert.ok(finder > -1, 'the finder is on the trains screen')
  assert.equal(src.split('<RailJourneyFinder').length - 1, 1, 'exactly one finder, so there is no second route')
  const board = src.indexOf('<EnrDayBoard')
  assert.ok(board > -1 && finder > board, 'the finder sits under the day board, not above it')
  const samples = src.indexOf('<EnrDatedSamples')
  const open = src.lastIndexOf('<details', samples)
  const close = src.indexOf('</details>', samples)
  assert.ok(open > -1 && close > samples, 'the saved reads are still folded in a details block')
  const folded = src.slice(open, close)
  assert.ok(folded.includes('<EnrDatedSamples'), 'sanity: that details block holds the saved reads')
  assert.ok(!folded.includes('RailJourneyFinder'), 'the search is not hidden inside a panel about saved reads')
  assert.ok(finder < open, 'the search comes before the folded reads')
})

test('the saved-reads label always names its days', () => {
  assert.equal(enrSampleDays({ '2026-11-22': 1, '2026-11-24': 1 }), '22–24 نوفمبر 2026')
  assert.equal(enrSampleDays({ '2026-11-22': 1 }), '22 نوفمبر 2026')
  // A span across a month or a year has no single month name; it still says both ends and their years.
  assert.equal(enrSampleDays({ '2026-11-22': 1, '2026-12-03': 1 }), '22 نوفمبر 2026 – 3 ديسمبر 2026')
  assert.equal(enrSampleDays({ '2026-12-28': 1, '2027-12-03': 1 }), '28 ديسمبر 2026 – 3 ديسمبر 2027')
  assert.equal(enrSampleDays({}), '')
  // The summary never falls back to a label with no date at all.
  assert.match(src, /enrSampleDays\(\)\?` \(\$\{enrSampleDays\(\)\}\)`:ts\(' \(أيام سابقة\)'\)/)
})
