import test from 'node:test'
import assert from 'node:assert/strict'
import { horusRows, otobeasCompanyTrips, OTOBEAS_SOURCE, HORUS_SEATS_CONFIRMED } from '../scripts/otobeas-horus.mjs'

// Shaped from the real answer for Cairo -> Hurghada on 2026-12-29, read 28 Dec 2026: Horus lists two trips, each
// with its own boarding points and its own clock, and the marketplace repeats a trip once per destination sub-route.
const boarding = (name, timestamp) => ({
  boarding_point: { station_id: 1001, name, hint: '', id: 1000110 },
  city: { city_name: 'القاهرة', id: 1 },
  date: { name: '01:00 صباحا', timestamp, id: 3 },
  location: { longitude: '', latitude: '' }
})

const horusTrip = (key, price, seats, classy, boardingPoints, destination = 'الغردقة', fetchedAt = '2026-12-27T22:04:45.440000Z') => ({
  trip_key: key,
  price,
  original_price: price,
  fetched_at: fetchedAt,
  company: { id: 56, name: 'حورس للنقل البري', official_name: 'حورس للنقل البري' },
  to: { city: { city_name: destination, id: 3 }, date: { name: '07:00 صباحا', timestamp: '2026-12-29 07:00:00', id: 15 } },
  boarding_timeStamp: boardingPoints[0].date.timestamp,
  boarding_list: boardingPoints,
  details: { class: { name: classy, id: 110 }, bus: { seats, booked_seats: 0, code: '', type: 'Bus' } }
})

const payload = {
  code: 200,
  status: 'success',
  data: [{
    search_type: 'bus',
    trips: [
      horusTrip('trips_1_3_2026-12-29_3', 430, 49, 'Smart', [boarding('الجيزة', '2026-12-29 01:00:00'), boarding('رمسيس', '2026-12-29 01:15:00')]),
      // The same trip again, as the marketplace sends it once per sub-route.
      horusTrip('trips_1_3_2026-12-29_3', 430, 49, 'Smart', [boarding('الجيزة', '2026-12-29 01:00:00'), boarding('رمسيس', '2026-12-29 01:15:00')]),
      horusTrip('trips_1_3_2026-12-29_7', 470, 56, 'Premium', [boarding('الجيزة', '2026-12-29 16:00:00')]),
      // A company we read from its own API: it must never be turned into a Horus row.
      { trip_key: 'trips_1_3_2026-12-29_9', price: 235, company: { id: 3, official_name: 'SuperJet' }, to: { city: { city_name: 'الغردقة' } }, boarding_list: [boarding('الترجمان', '2026-12-29 04:30:00')], details: { class: { name: 'VIP' }, bus: { seats: 30, booked_seats: 0 } } }
    ]
  }],
  provider_errors: []
}

test('the same trip repeated per sub-route is counted once', () => {
  assert.equal(otobeasCompanyTrips(payload).length, 2, 'trip_key is the identity, so the duplicate collapses')
  const giza = horusRows(payload, { date: '2026-12-29' }).find(r => r.origin === 'الجيزة' && r.serviceClass === 'Smart')
  assert.equal(giza.departureCount, 1, 'a duplicated trip must not double the departure count the screen prints')
})

test('each boarding point carries its own clock, not the trip\'s first one', () => {
  const rows = horusRows(payload, { date: '2026-12-29' })
  const giza = rows.find(r => r.origin === 'الجيزة' && r.serviceClass === 'Smart')
  const ramses = rows.find(r => r.origin === 'رمسيس' && r.serviceClass === 'Smart')
  assert.equal(giza.earliestDeparture, '2026-12-29T01:00')
  assert.equal(ramses.earliestDeparture, '2026-12-29T01:15', 'printing the trip\'s first time beside Ramses would send a person there an hour early')
  assert.deepEqual(ramses.stopsAr, ['رمسيس', 'الغردقة'], 'the row names the stop the person actually boards at')
})

test('Horus seats are not published until the subtraction has a second source', () => {
  // 56 with booked_seats 4 is a 60-seat coach, not 56 seats for sale: `seats` is constant per class for Horus while it
  // varies per departure for Super Jet, and only the varying one is availability. The subtraction is what Horus's
  // availability will be, but nothing on Horus's side can confirm it yet, so no row prints a number.
  assert.equal(HORUS_SEATS_CONFIRMED, false)
  for (const row of horusRows(payload, { date: '2026-12-29' })) {
    assert.equal(row.seatsAvailable, null, 'an unconfirmed count must reach the screen as null, which reads "not confirmed"')
  }
})

test('the price is the cheapest of the row and the row says it came from a marketplace', () => {
  const rows = horusRows(payload, { date: '2026-12-29' })
  const giza = rows.find(r => r.origin === 'الجيزة' && r.serviceClass === 'Smart')
  assert.equal(giza.startFrom, 430)
  assert.equal(giza.source, OTOBEAS_SOURCE)
  assert.match(giza.source, /resale marketplace, not the operator/, 'a marketplace price is not the company\'s price, and the screen has to be able to say so')
})

test('the freshness of the price is the marketplace\'s own read, kept apart from ours', () => {
  const giza = horusRows(payload, { date: '2026-12-29', readAtIso: '2026-12-28T10:00:00.000Z' }).find(r => r.origin === 'الجيزة')
  assert.equal(giza.priceFetchedAtIso, '2026-12-27T22:04:45.440000Z', 'Otobeas read the operator on 27 Dec, so that is how fresh the price is')
  assert.equal(giza.priceFetchedAt, '2026-12-27')
})

test('another company\'s trips never become Horus rows', () => {
  const ids = horusRows(payload, { date: '2026-12-29' }).map(r => r.id)
  assert.ok(ids.every(id => id.startsWith('horus-otobeas-')), 'only company 56 is Horus')
  assert.equal(ids.some(id => id.includes('SuperJet')), false)
})

test('a payload with no Horus trips yields no rows rather than an empty-looking day', () => {
  assert.deepEqual(horusRows({ data: [{ trips: [] }] }, { date: '2026-12-29' }), [])
  assert.deepEqual(horusRows(null, { date: '2026-12-29' }), [])
})
