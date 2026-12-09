import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const data = readFileSync(new URL('../src/data/transit.js', import.meta.url), 'utf8')

// A fare is only worth showing if the screen can say which page it came from and when it was read. The public bus
// rows already do it; these hold the two networks on the transit tab to the same rule.
test('the BRT fare prints its own page and the day it was read', () => {
  assert.ok(transit.includes('data-testid="brt-fare-source"'), 'the BRT fare carries a source line')
  assert.ok(transit.includes('href={BRT_ROUTE.faresSourceUrl}'), 'the source line links to the page the fare came from')
  assert.ok(transit.includes('{arDate(BRT_ROUTE.faresCheckedAt)}'), 'the source line prints the day the fare was read')
  assert.match(data, /faresSourceUrl:\s*'https?:\/\/www\.cairo\.gov\.eg\//, 'the BRT fares name the Cairo governorate page')
  assert.match(data, /faresCheckedAt:\s*'\d{4}-\d{2}-\d{2}'/, 'the BRT fares carry a read day, not a month')
})

test('the tab line under the BRT fares names the body the fares came from', () => {
  const line = transit.match(/brt:'([^']*)'/)
  assert.ok(line, 'the BRT source line exists')
  assert.match(line[1], /محافظة القاهرة/, 'the line credits the governorate page the fares were read from')
  assert.doesNotMatch(line[1], /الهيئة القومية للأنفاق/, 'it no longer credits the tunnels authority for a governorate figure')
})

test('the LRT fare prints the page and day it was read from', () => {
  assert.ok(transit.includes('data-testid="lrt-fare-source"'), 'the network fare carries a source line')
  assert.ok(transit.includes('href={n.faresSourceUrl}'), 'the source line links to the page')
  const block = data.slice(data.indexOf("id:'lrt'"), data.indexOf("id:'monorail_east'"))
  assert.match(block, /faresSourceUrl:'https?:\/\/cairo\.gov\.eg\//, 'the LRT fares name the governorate page')
  assert.match(block, /faresCheckedAt:\s*'\d{4}-\d{2}-\d{2}'/, 'the LRT fares carry a read day')
})

// A month is not a day. Where the source only says «نوفمبر 2026», the screen says exactly that and does not dress
// it up as a fresh reading.
test('the source date line prints the stamp the source itself gives', () => {
  assert.ok(transit.includes('data-testid="transit-source-date"'), 'the tab prints the source\'s own update stamp')
  // Changed when the metro tab started reading two sources on two days: the fares come from the governorate
  // ticket page (read 2026-12-09, stamps itself June 2026) and the station count from the tunnels authority
  // (November 2026). A tab read on one day still prints the recorded stamp; a tab read on two days prints each
  // date beside what it belongs to, because a date printed under another source's numbers is a wrong claim.
  // Pinned to the JSX expression that prints the date, not to a token that survives the line being deleted.
  // A tab with one read prints the recorded stamp through this exact expression; deleting the source-date
  // line from the screen now fails this test.
  assert.ok(transit.includes("{SOURCE_DATE_BY_TAB[sub]||('آخر تحديث مكتوب على المصدر: '+TRANSIT_SOURCES[sub].verifiedAt+'.')}"), 'the source-date line prints the recorded stamp through this exact expression, not a computed date')
  assert.ok(transit.includes('SOURCE_DATE_BY_TAB={'), 'a tab whose sources were read on different days prints each date beside what it belongs to')
})
