// «مشاويري»: العداد والصفوف والكارت على الرئيسية من مصدر واحد.
//
// A saved row whose service the catalog does not know used to get three different answers: the button
// counted it, the panel dropped it without a word, and the home card offered it under a name that
// opens nothing. These tests hold the single rule that replaced all three - a row is a trip only while
// the catalog answers for its service - and the property the owner asked for in his own words: the
// number is the number of rows actually drawn, not the length of the stored array.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tripsWithService, orphanTrips, upcomingTrip } from '../src/utils/tripBasket.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const app = read('../src/App.jsx')
const home = read('../src/components/HomeHub.jsx')

const CATALOG = ['car-license-renewal', 'birth-cert']
const byId = (id) => (CATALOG.includes(id) ? { id, name: id } : undefined)
const catalogHas = (id) => CATALOG.includes(id)
const row = (svc, name = svc) => ({ k: `${svc}.x`, svc, name, v: null, fee: 0, feePicked: false })
const ghost = row('svc-that-left-the-catalog', 'خدمة قديمة مش موجودة')
// Exactly what the panel draws: one card per row the catalog answers for.
const drawnRows = (trips) => tripsWithService(trips, byId)

test('the button counts the rows the panel draws, not the length of the stored array', () => {
  const cases = [
    { name: 'empty', trips: [], drawn: 0, stored: 0 },
    { name: 'one live row', trips: [row('car-license-renewal')], drawn: 1, stored: 1 },
    { name: 'only a ghost', trips: [ghost], drawn: 0, stored: 1 },
    { name: 'a ghost in front', trips: [ghost, row('car-license-renewal')], drawn: 1, stored: 2 },
    { name: 'a ghost behind', trips: [row('birth-cert'), ghost], drawn: 1, stored: 2 },
    { name: 'nothing but ghosts', trips: [ghost, row('gone-too')], drawn: 0, stored: 2 },
    { name: 'storage was not a list', trips: null, drawn: 0, stored: 0 },
  ]
  for (const item of cases) {
    const rows = drawnRows(item.trips)
    assert.equal(rows.length, item.drawn, `${item.name}: the panel draws ${item.drawn}`)
    assert.equal(tripsWithService(item.trips, byId).length, rows.length, `${item.name}: the counter is that number`)
    for (const drawn of rows) assert.ok(byId(drawn.svc), `${item.name}: every counted row can be drawn`)
    if (item.stored !== item.drawn) {
      assert.notEqual(rows.length, item.stored, `${item.name}: the counter is not the stored length`)
    }
  }
})

test('the ghost is the row that gets removed, and a row with a live service never is', () => {
  const removed = orphanTrips([row('car-license-renewal'), ghost], catalogHas)
  assert.deepEqual(removed.map((item) => item.k), [ghost.k], 'only the row nothing answers for')
  assert.equal(orphanTrips([row('birth-cert'), row('car-license-renewal')], catalogHas).length, 0, 'live rows stay')
  assert.equal(orphanTrips(null, catalogHas).length, 0, 'a missing list removes nothing')
})

test('the home card is the first row the panel would draw, never a ghost', () => {
  assert.equal(upcomingTrip([ghost, row('car-license-renewal')], byId).svc, 'car-license-renewal')
  assert.equal(upcomingTrip([row('birth-cert'), ghost], byId).svc, 'birth-cert')
  assert.equal(upcomingTrip([ghost], byId), null, 'a basket of ghosts leaves the card off the screen')
  assert.equal(upcomingTrip(null, byId), null)
})

test('App.jsx counts, draws and previews from the one list', () => {
  assert.ok(app.includes('const liveTrips=tripsWithService(trips,byId)'), 'one list for the basket')
  assert.ok(app.includes('{liveTrips.length?`مشاويري (${liveTrips.length})`'), 'the button counts that list')
  assert.equal(app.includes('{trips.length?`مشاويري (${trips.length})`'), false, 'and no longer the raw array length')
  assert.ok(app.includes('const rows=liveTrips.map(t=>({t,s:byId(t.svc)})).map('), 'the panel draws that list')
  assert.equal(app.includes('nextTripRow'), false, 'the card is picked in HomeHub from the same helper, not here')
  assert.ok(app.includes("tombstoneNow('expenses',gone,'rfq_trips')"), 'a removed row is tombstoned on the account')
  assert.ok(app.includes('const gone=orphanTrips(trips,catalogHas)'), 'and the removal reads the catalog, not the screen')
})

test('the home card is picked with the same rule, not as the first stored row', () => {
  assert.equal(home.includes('savedTrips[0]'), false, 'the card cannot take the first row without asking the catalog')
  assert.ok(home.includes("const SERVICE_IDS = new Set(BUILTIN.map((row) => row.id))"), 'it knows the whole catalog')
  assert.ok(home.includes("upcomingTrip(ls.getJson('rfq_trips',[]),id=>SERVICE_IDS.has(id))"), 'and filters the basket with it')
  assert.ok(home.includes('onClick={()=>nextTrip.svc?openService(nextTrip.svc)'), 'and opens the errand it names')
})
