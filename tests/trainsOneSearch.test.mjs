import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = name => readFileSync(new URL(`../src/components/${name}`, import.meta.url), 'utf8')
const transit = read('Transit.jsx')

// The tab used to carry three route surfaces: the day board's pickers, the finder's pickers, and the saved
// read's station buttons. One search box now owns the route and the day, and every list below it reads that
// same selection, so two answers on one screen can never be about two different journeys.
test('one search box owns the route and the day for every list on the tab', () => {
  assert.equal((transit.match(/<TrainsSearch/g) || []).length, 1, 'exactly one search box')
  assert.equal((transit.match(/<TrainsFilters/g) || []).length, 1, 'exactly one filter sheet')
  assert.match(transit, /<EnrDayBoard lang=\{lang\} fromName=\{trainRoute\.from\} toName=\{trainRoute\.to\} date=\{trainRoute\.date\}/, 'the board asks about the shared route, and nothing else can block or override it')
  assert.match(transit, /<RailJourneyFinder lang=\{lang\} from=\{trainRoute\.from\} to=\{trainRoute\.to\} date=\{trainRoute\.date\}/, 'the catalogue answers about the same route')
  assert.match(transit, /<EnrDatedSamples[^>]*fromName=\{trainRoute\.from\} toName=\{trainRoute\.to\}/, 'and the saved read follows it too')
})

test('no list keeps a route surface of its own', () => {
  const board = read('EnrDayBoard.jsx')
  const finder = read('RailJourneyFinder.jsx')
  const samples = read('EnrDatedSamples.jsx')
  assert.equal(board.includes('enr-day-pick-'), false, 'the board lost its own station buttons')
  assert.equal(board.includes('setPicker'), false, 'and its own picker sheet')
  assert.equal(finder.includes('StationPicker'), false, 'the finder lost its own station pickers')
  assert.equal(samples.includes('{stationButton('), false, 'the saved read lost its own station buttons')
  // The one search box is the only place a station is chosen.
  assert.ok(read('TrainsSearch.jsx').includes('trains-pick-'))
})

test('the sheet holds both lists\' filters, and clearing it clears both', () => {
  const sheet = read('TrainsFilters.jsx')
  assert.ok(sheet.includes('قطارات اليوم'), 'the board group is in the sheet')
  assert.ok(sheet.includes('القراءات المسجلة'), 'the saved-read group is in the sheet')
  assert.match(transit, /onClear=\{\(\)=>setTrainFilters\(\{period:'all',klass:'all',sort:'time',boardKlass:'',availableOnly:false\}\)\}/, 'one clear empties every group')
})
