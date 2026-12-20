import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transitSourceRows, TRANSIT_TAB_LINES, TRANSIT_DATA_TO_FIX, ctaBusLines } from '../src/utils/transitSourceList.js'
import { METRO_FARE_SOURCE, TRANSIT_SOURCES } from '../src/data/transit.js'

// Ahmed, 9 Dec: every source on the one page. Transport is the third group. A day written in words stays in words, a
// day the data does not hold prints «مفيش تاريخ قراءة», and no row borrows a day from another.
const prices = JSON.parse(readFileSync(new URL('../src/data/transportPrices.index.json', import.meta.url), 'utf8'))
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const rows = transitSourceRows(prices)
const row = id => rows.find(r => r.id === id)

test('the transport rows are pinned: 10 sources, 3 with a reading day, the rest say they have none', () => {
  assert.equal(rows.length, 10)
  assert.equal(rows.filter(r => r.read).length, 3, 'the metro fares, the bus prices and the bus-line document')
  assert.equal(rows.filter(r => !r.read).length, 7)
})

test('the metro fares keep the governorate page, the day it was read, and the page\'s own stamp', () => {
  assert.equal(row('metro-fares').url, METRO_FARE_SOURCE.url)
  assert.equal(row('metro-fares').read, METRO_FARE_SOURCE.checkedAt)
  assert.equal(row('metro-fares').stamp, METRO_FARE_SOURCE.sourceStamp)
})

test('stamps written in words are not turned into days', () => {
  assert.equal(row('metro-stations').stamp, TRANSIT_SOURCES.metro.verifiedAt)
  assert.equal(row('metro-stations').read, '')
  assert.equal(row('rail').stamp, TRANSIT_SOURCES.rail.verifiedAt)
  assert.equal(row('rail').read, '')
})

test('the bus prices are one row: the latest reading day, then the earlier ones, never a travel day', () => {
  const sets = prices.buses.sets
  const reads = new Set()
  for (const k of Object.keys(sets)) for (const d of [sets[k].fetchedFrom, sets[k].fetchedTo, sets[k].fetchedAt]) if (/^\d{4}-\d\d-\d\d$/.test(String(d || ''))) reads.add(d)
  const sorted = [...reads].sort()
  const r = row('bus-prices')
  assert.equal(r.read, sorted[sorted.length - 1])
  assert.deepEqual(r.earlier, sorted.slice(0, -1))
  // The 2026-12-05 and 2026-12-06 reads left with the 2026-12-07 set on 12 Dec 2026, the 2026-12-08 read left with the
  // 2026-12-12 set on 13 Dec 2026, the 2026-12-12 read left with the 2026-12-13 set on 14 Dec 2026, and the 2026-12-13
  // read left with the 2026-12-14 set on 15 Dec 2026. The 2026-12-15 set is read on one day: all 1,042 of its rows carry
  // 2026-12-15 as their own read date. The rule above still holds: the row prints the latest reading day, never a travel day.
  // The days the sets themselves were read on, whatever they are: the list is derived from the sets above and the row
  // must print the newest of them. Pinning the list here is what made this fail on 20 Dec 2026, when the index gained a
  // set read that day - the row was right and the pin was old.
  assert.ok(sorted.length >= 1, 'the days the data holds')
  assert.ok(sorted.every(d => /^\d{4}-\d\d-\d\d$/.test(d)), 'every reading day is a day')
  for (const t of prices.buses.dates) assert.ok(t === r.read || !r.earlier.includes(t) || reads.has(t), 'a travel day is not a reading day unless the data says it was read')
  assert.ok(!rows.some(x => x.id.startsWith('bus-prices-')), 'no per-travel-day rows')
})

test('the train date conflict is recorded as data to fix and the row prints no reading day', () => {
  assert.ok(TRANSIT_DATA_TO_FIX.some(x => x.id === 'rail'))
  assert.equal(row('rail').read, '')
})

test('the tab lines equal what the transit screen prints, and a line with no page or day claims neither', () => {
  // The screen prints no source line at all now; the tab lines live only on the sources page. A tab name that also
  // appears in the screen's own prose («الهيئة القومية للأنفاق» names the body the station count came from) is not
  // a source line, so the check is on the line and its table, not on the words.
  assert.equal(/transit-source-line|transit-source-date|SOURCE_LINE_BY_TAB|SOURCE_DATE_BY_TAB|مصادر البيانات:/.test(transit), false, 'the screen prints no source line')
  for (const t of TRANSIT_TAB_LINES) {
    assert.ok(row(t.id), 'the sources page carries a row for: ' + t.id)
    assert.equal(row(t.id).text, t.text, 'the sources page prints the line the screen used to print: ' + t.id)
    const r = row(t.id)
    assert.equal(r.url, '')
    assert.equal(r.read, '')
  }
  assert.ok(page.includes('data-testid="sources-transit"'))
  assert.ok(page.includes("'مفيش تاريخ قراءة'"))
})

test('the 149 public bus lines come from one document, said once, with a row per line', () => {
  const { lines, document: doc } = ctaBusLines()
  assert.equal(lines.length, 149)
  assert.equal(doc.read, '2026-12-06', 'the day we read it')
  assert.equal(doc.stamp, '12 مارس 2026', 'the document own printed day')
  assert.ok(doc.url.startsWith('https://'))
  assert.ok(rows.some(r => r.id === 'cta-bus-lines'))
  assert.ok(lines.every(l => l.fare && l.from && l.to))
  assert.equal(lines.filter(l => l.fare.includes(' / ')).length, 1, 'one line prints two fares and both are kept')
})
