import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transitSourceRows, TRANSIT_TAB_LINES } from '../src/utils/transitSourceList.js'
import { METRO_FARE_SOURCE, TRANSIT_SOURCES } from '../src/data/transit.js'

// Ahmed, 9 Dec: every source on the one page. Transport is the third group. A day written in words stays in words, a
// day the data does not hold prints «مفيش تاريخ قراءة», and no row borrows a day from another.
const prices = JSON.parse(readFileSync(new URL('../src/data/transportPrices.index.json', import.meta.url), 'utf8'))
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const rows = transitSourceRows(prices)
const row = id => rows.find(r => r.id === id)

test('the transport rows are pinned: 12 sources, 5 with a reading day, the rest say they have none', () => {
  assert.equal(rows.length, 12)
  assert.equal(rows.filter(r => r.read).length, 5, 'the metro fares and the four bus price sets')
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

test('each bus price set carries the read range its own set holds', () => {
  const sets = prices.buses.sets
  for (const k of Object.keys(sets)) {
    const r = row('bus-prices-' + k)
    assert.ok(r, k)
    assert.equal(r.read, sets[k].fetchedFrom || sets[k].fetchedAt)
  }
})

test('the tab lines equal what the transit screen prints, and a line with no page or day claims neither', () => {
  for (const t of TRANSIT_TAB_LINES) {
    assert.ok(transit.includes(t.text), 'the screen still prints: ' + t.text)
    const r = row(t.id)
    assert.equal(r.url, '')
    assert.equal(r.read, '')
  }
  assert.ok(page.includes('data-testid="sources-transit"'))
  assert.ok(page.includes("'مفيش تاريخ قراءة'"))
})
