import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tripPricesFor, cairoToday } from '../src/utils/intercityTripPrice.js'

const prices = {
  ic_x: { travelDate: '2026-12-10', readAt: '2026-12-09T07:00:00+02:00', source: 'https://go-bus.com/api/getTrips?from=8&to=18&tripDate=10%2F12%2F2026', trips: [{ time: '00:50', class: 'Super Go D', price: 220 }] },
}

test('a trip price shows on its own day and before it, and is gone once the day has passed', () => {
  assert.ok(tripPricesFor({ id: 'ic_x' }, prices, '2026-12-09'), 'the day before the trip')
  assert.ok(tripPricesFor({ id: 'ic_x' }, prices, '2026-12-10'), 'the travel day itself')
  assert.equal(tripPricesFor({ id: 'ic_x' }, prices, '2026-12-11'), null, 'a price for a bus that already left is not a price')
})

test('nothing is printed when there is no price: no dash, no zero, no «غير متاح»', () => {
  assert.equal(tripPricesFor({ id: 'ic_missing' }, prices, '2026-12-09'), null, 'a line with no read')
  assert.equal(tripPricesFor({ id: 'ic_empty' }, { ic_empty: { travelDate: '2026-12-10', trips: [] } }, '2026-12-09'), null, 'an empty search')
  assert.equal(tripPricesFor({ id: 'ic_bad' }, { ic_bad: { travelDate: '', trips: [{ time: '01:00', class: 'A', price: 10 }] } }, '2026-12-09'), null, 'no travel day, no block')
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.ok(ui.includes('intercity-trip-price'), 'the block exists')
  assert.match(ui, /const tp=tripPricesFor\(item,intercityTripPrices\);if\(!tp\)return null/, 'no trip price means no block at all, not an empty state')
})

test('the block is its own field, named as a trip price, with the travel day and the read day apart', () => {
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.match(ui, /data-testid="intercity-trip-price"/)
  assert.match(ui, /سعر الرحلة/, 'it is named a trip price, never a fare')
  assert.match(ui, /tp\.travelDate/, 'the travel day is printed')
  assert.match(ui, /tp\.readAt/, 'the read day is printed beside it')
  // 10 Dec 2026 (Ahmed, item 13): the search a price came from left the row and is listed on the sources page, so the
  // block keeps the price and both days and prints no source link, and the sources page carries every trip price that
  // has one. The test holds both ends: nothing removed, only moved.
  assert.ok(!ui.includes('href={tp.source}'), 'the trip price row prints no source link any more')
  assert.ok(!ui.includes('isValidHttpsUrl(tp.source)&&<></>'), 'and leaves no empty fragment where the link was')
  const sourcesPage = readFileSync('src/components/SourcesPage.jsx', 'utf8')
  assert.match(sourcesPage, /data-testid="sources-transit-count"/, 'the sources page counts its transport sources')
  const transitList = readFileSync('src/utils/transitSourceList.js', 'utf8')
  assert.match(transitList, /tripPrices/, 'the trip price records feed the sources page')
  assert.match(transitList, /أسعار رحلات بين المدن/, 'and are listed as trip prices, not as a fare')
  assert.equal(ui.split('tripPricesFor(').length - 1, 1, 'the trip prices are read in one place only, the trip block')
})

test('today is the user\'s own calendar day, not a UTC day', () => {
  const late = new Date('2026-12-09T22:30:00Z') // 00:30 on the 10th in Cairo
  assert.equal(cairoToday(late), '2026-12-10')
})
