import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUS_FARE_COVERAGE as c } from '../src/data/busFareCoverage.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const set = idx.buses.sets['2026-12-12']
const rows = set.origins.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/bus/${o.file}`, 'utf8')))

test('the 2026-12-12 bus set is one day, one file per origin, and the index counts what the files hold', () => {
  assert.ok(set, 'the set must exist')
  assert.equal(set.travelDate, '2026-12-12')
  assert.equal(set.fetchedAt, '2026-12-08')
  assert.equal(set.origins.length, 56)
  assert.equal(new Set(set.origins.map(o => o.file)).size, 56, 'a chunk file may belong to only one origin')
  for (const o of set.origins) {
    assert.match(o.file, /^bus-1212-\d\d\.json$/, 'a set file carries its own date so it cannot be served under another day')
    assert.equal(JSON.parse(readFileSync(`src/data/transportPrices/bus/${o.file}`, 'utf8')).length, o.rows, o.file)
  }
  assert.equal(set.origins.reduce((a, o) => a + o.rows, 0), set.total)
  assert.equal(rows.length, set.total)
  assert.ok(idx.buses.dates.includes('2026-12-12'))
  assert.equal(idx.buses.total, Object.values(idx.buses.sets).reduce((a, s) => a + s.total, 0))
})

test('every row in the set carries its own source query and both dates, and no other operator is claimed', () => {
  assert.equal(rows.length, c.rows)
  for (const r of rows) {
    assert.ok(['Go Bus', 'High Jet'].includes(r.operator), r.id)
    assert.equal(r.priceTravelDate, '2026-12-12', r.id)
    assert.equal(r.priceFetchedAt, '2026-12-08', r.id)
    assert.ok(Number.isSafeInteger(r.startFrom) && r.startFrom > 0, r.id)
    assert.match(r.sourceUrl, /^https:\/\/go-bus\.com\/api\/getTrips\?from=\d+&to=\d+&tripDate=12%2F12%2F2026$|^https:\/\/www\.new\.highjet-eg\.com\/api\/trips\.php\?date=2026-12-12$/, r.id)
  }
  // The engine that served Super Jet and Blue Bus refuses every request without the carriers' own
  // retailer number, and that number is not ours, so this set carries neither of them.
  assert.ok(!rows.some(r => /super jet|superjet|blue bus/i.test(r.operator)), 'no Super Jet or Blue Bus row may appear in this set')
  assert.equal(rows.filter(r => r.operator === 'Go Bus').length, c.gobusRows)
  assert.equal(rows.filter(r => r.operator === 'High Jet').length, c.highjetRows)
})

test('the coverage line states what is covered and what is not, from the numbers the set was built with', () => {
  assert.equal(c.pairsPossible, c.stationsListed * (c.stationsListed - 1))
  assert.ok(c.pairsCovered > 0 && c.pairsCovered < c.pairsPossible)
  assert.ok(c.stationsSellable < c.stationsListed)
  assert.equal(c.readAt, '2026-12-08')
  assert.equal(c.travelDate, set.travelDate)
  const src = readFileSync('src/components/BusLiveTrips.jsx', 'utf8')
  assert.match(src, /data-testid="bus-fare-coverage"/)
  assert.match(src, /BUS_FARE_COVERAGE\.pairsCovered/)
  assert.match(src, /مش مغطى/)
})

test('no intercity bus row claims a fare it cannot point at', () => {
  const src = readFileSync('src/data/transit.js', 'utf8')
  const start = src.indexOf('export const INTERCITY_BUSES = [')
  const open = src.indexOf('[', start)
  let depth = 0
  let end = -1
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '[') depth += 1
    else if (src[i] === ']') { depth -= 1; if (depth === 0) { end = i; break } }
  }
  const rows = JSON.parse(src.slice(open, end + 1))
  for (const row of rows) {
    // A row may only carry a verification date when its link actually reaches the read that produced it.
    if (row.fareVerifiedAt) assert.match(row.url, /[?&=]/, `${row.id}: a site root is not a source`)
  }
  const gobus = rows.filter(r => String(r.company).includes('جو باص'))
  assert.ok(gobus.length > 0)
  for (const row of gobus) {
    assert.match(row.fare, /مش معروض للبيع أونلاين على جوباص|السعر بيفرق حسب المحطة/, row.id)
    assert.equal(row.unconfirmed, true, row.id)
  }
})
