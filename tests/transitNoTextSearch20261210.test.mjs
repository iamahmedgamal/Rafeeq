// Main, 10 Dec: «مفيش بحث نصي على خرائط جوجل في أي مكان» — the rule is not Places-only. The BRT station rows carried
// a Maps search built from the station name, which is the one thing the rule forbids. A row now gets a link only
// when the station carries a verified coordinate pair, the same shape placeMapUrl uses for an office pin.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const transit = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const { brtStationMapUrl } = await import('../src/utils/transitLinks.js')

test('no Google Maps text search is left in the transit screen', () => {
  assert.ok(!transit.includes('maps/search'), 'the search-by-name link is gone')
  assert.match(transit, /brtStationMapUrl\(s\)&&<a href=\{brtStationMapUrl\(s\)\}/, 'the station link is gated on the coordinate answer')
})

test('a station with no verified coordinates renders no link', () => {
  for (const name of ['عدلي منصور', 'المعادي', 'المريوطية']) {
    assert.equal(brtStationMapUrl(name), null, `${name} has no verified pair, so it has no link`)
  }
  assert.equal(brtStationMapUrl('عدلي منصور', { 'عدلي منصور': { lat: 'x', lng: 31 } }), null, 'a non-numeric pair is not a coordinate')
  assert.equal(brtStationMapUrl('عدلي منصور', { 'عدلي منصور': { lat: 200, lng: 31 } }), null, 'an out-of-range pair is not a coordinate')
})

test('a station with a verified pair gets a route link to that exact point', () => {
  const url = brtStationMapUrl('عدلي منصور', { 'عدلي منصور': { lat: 30.1465, lng: 31.4495 } })
  assert.equal(url, 'https://www.google.com/maps/dir/?api=1&destination=30.1465,31.4495')
  assert.ok(!url.includes('query='), 'a route to a point, never a search by name')
})
