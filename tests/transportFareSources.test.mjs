import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const data = readFileSync(new URL('../src/data/transit.js', import.meta.url), 'utf8')

// A fare is only worth showing if the screen can say which page it came from and when it was read. The public bus
// rows already do it; these hold the two networks on the transit tab to the same rule.
test('the BRT fare prints its own page and the day it was read', () => {
  assert.equal(transit.includes('data-testid="brt-fare-source"'), false, 'the BRT fare no longer prints a source line beside the price')
  assert.match(data, /faresSourceUrl:\s*'https?:\/\/www\.cairo\.gov\.eg\//, 'the BRT fares name the Cairo governorate page')
  assert.match(data, /faresCheckedAt:\s*'\d{4}-\d{2}-\d{2}'/, 'the BRT fares carry a read day, not a month')
})

test('the BRT and LRT fares still carry the page and the day in the data', () => {
  assert.match(data, /faresSourceUrl:\s*'https?:\/\/www\.cairo\.gov\.eg\//, 'the BRT fares name the Cairo governorate page')
  assert.match(data, /faresCheckedAt:\s*'\d{4}-\d{2}-\d{2}'/, 'the BRT fares carry a read day, not a month')
})

test('the LRT fare prints the page and day it was read from', () => {
  assert.equal(transit.includes('data-testid="lrt-fare-source"'), false, 'the network fare no longer prints a source line beside the price')
  const block = data.slice(data.indexOf("id:'lrt'"), data.indexOf("id:'monorail_east'"))
  assert.match(block, /faresSourceUrl:'https?:\/\/cairo\.gov\.eg\//, 'the LRT fares name the governorate page')
  assert.match(block, /faresCheckedAt:\s*'\d{4}-\d{2}-\d{2}'/, 'the LRT fares carry a read day')
})

// A month is not a day. Where the source only says «نوفمبر 2026», the screen says exactly that and does not dress
// it up as a fresh reading.
test('the screen prints no source date: the sources page carries every stamp', () => {
  assert.equal(transit.includes('transit-source-date'), false, 'no tab prints a source date under the prices')
  assert.equal(transit.includes('SOURCE_DATE_BY_TAB'), false, 'the per-tab date table is gone from the screen')
})
