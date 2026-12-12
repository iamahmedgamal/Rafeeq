// Super Jet as the third live operator: the four rules measured on 2026-12-12, as tests.
// Every fixture is a trimmed copy of a real answer from superjet-eg.com.
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  BUS_HANDOFFS,
  BUS_LIVE_OPERATORS,
  mergeSuperJetRows,
  parseSuperJetRows,
  seatsLine,
  superJetStationPairs,
  superJetTripCards,
  superJetWindowOpen,
  superJetCitiesOf
} from '../src/utils/liveBusTrips.js'

const row = ({
  id = 197747,
  tripTime = '2026-12-13 05:30:00',
  seats = 27,
  price = 225,
  fromStation = 'عبدالمنعم رياض',
  fromStationId = 5,
  toStation = 'محرم بك',
  toStationId = 7,
  degree = 'VIP',
  degreeId = 6
} = {}) => ({
  id,
  degree_id: degreeId,
  from_station_id: fromStationId,
  to_station_id: toStationId,
  price,
  round_price: price * 2,
  back_price: price,
  degree,
  fromCity: 'القاهرة',
  toCity: 'الاسكندرية',
  fromStation,
  toStation,
  bus_type: degree,
  timeInMinutes: 60,
  available_seats: seats,
  tripTime,
  tripDate: tripTime.slice(0, 10)
})

const payload = (...rows) => ({ status: true, message: '', data: rows })

const catalog = [
  {
    id: '19',
    name: 'القاهرة',
    stations: [
      { id: '1', name: 'المطار' },
      { id: '3', name: 'رمسيس' },
      { id: '5', name: 'عبدالمنعم رياض' },
      { id: '6', name: 'الجيزة' },
      { id: '144', name: 'نادي السكة' }
    ]
  },
  { id: '20', name: 'الاسكندرية', stations: [{ id: '7', name: 'محرم بك' }] }
]

test('سوبر جيت is a live operator row and no longer a handoff', () => {
  const ids = BUS_LIVE_OPERATORS.map(op => op.id)
  assert.deepEqual(ids, ['gobus', 'highjet', 'superjet'])
  const superjet = BUS_LIVE_OPERATORS.find(op => op.id === 'superjet')
  assert.equal(superjet.nameAr, 'سوبر جيت')
  assert.equal(superjet.seatMap, false, 'trip-details answers 401, so no seat-map button is offered')
  assert.equal(superjet.direct, true, 'its api sends Access-Control-Allow-Origin: *, so no relay')
  assert.ok(!BUS_HANDOFFS.some(item => item.id === 'superjet'), 'a live operator is not also a handoff')
})

test('the catalogue is read on the verified field names', () => {
  const cities = superJetCitiesOf({
    status: true,
    data: [
      { id: 19, name: 'القاهرة', stations: [{ id: 1, name: 'المطار' }, { id: 3, name: 'رمسيس' }] },
      { id: 20, name: 'الاسكندرية', stations: [] },
      { id: 21, name: '', stations: [{ id: 9, name: 'سوهاج' }] }
    ]
  })
  assert.equal(cities.length, 1, 'a city with no stations or no name is dropped, never invented')
  assert.deepEqual(cities[0].stations.map(s => s.id), ['1', '3'])
})

test('a city pair expands to its station pairs and is capped', () => {
  assert.equal(superJetStationPairs(catalog, '19', '20').length, 5)
  assert.equal(superJetStationPairs(catalog, '19', '20', 2).length, 2)
  assert.deepEqual(superJetStationPairs(catalog, '19', '19'), [], 'the same city twice is not a route')
  assert.deepEqual(superJetStationPairs(catalog, '19', '99'), [], 'an unknown city is not a route')
})

test('only the asked day survives, and a row with no hour is dropped', () => {
  const rows = parseSuperJetRows(
    payload(
      row(),
      row({ id: 197806, tripTime: '2026-12-14 06:30:00' }),
      row({ id: 197867, tripTime: '' }),
      row({ id: 198275, seats: null })
    ),
    '2026-12-13'
  )
  assert.equal(rows.length, 2, 'two of four rows are on the asked day and carry an hour')
  assert.equal(rows[0].departAt, '2026-12-13T05:30:00')
  assert.equal(rows[0].seatsLeft, 27)
  assert.equal(rows[0].fareEgp, 225, 'the fare is EGP as published, not piastres')
  assert.equal(rows[1].seatsLeft, null, 'a missing count is uncertain, never zero')
})

test('a rejected station answer is no rows, not a crash', () => {
  assert.deepEqual(parseSuperJetRows({ status: false, message: 'المحطة غير موجودة', data: [] }, '2026-12-13'), [])
})

test('the same bus from three stations is one trip with three boarding stations', () => {
  const hurghada = [
    row({ id: 201662, tripTime: '2026-12-14 00:55:00', seats: 41, price: 420, fromStation: 'عبدالمنعم رياض', fromStationId: 5, toStation: 'الغردقة', toStationId: 18, degree: 'Five stars', degreeId: 8 }),
    row({ id: 201662, tripTime: '2026-12-14 00:40:00', seats: 41, price: 420, fromStation: 'الجيزة', fromStationId: 6, toStation: 'الغردقة', toStationId: 18, degree: 'Five stars', degreeId: 8 }),
    row({ id: 201662, tripTime: '2026-12-14 01:25:00', seats: 41, price: 420, fromStation: 'نادي السكة', fromStationId: 144, toStation: 'الغردقة', toStationId: 18, degree: 'Five stars', degreeId: 8 }),
    row({ id: 201602, tripTime: '2026-12-14 08:30:00', seats: 47, price: 420, fromStation: 'عبدالمنعم رياض', fromStationId: 5, toStation: 'الغردقة', toStationId: 18, degree: 'Five stars', degreeId: 8 })
  ]
  const merged = mergeSuperJetRows(hurghada.flatMap(item => parseSuperJetRows(payload(item), '2026-12-14')))
  assert.equal(merged.length, 2, 'four answers are two buses')
  const first = merged[0]
  assert.equal(first.tripId, '201662')
  assert.equal(first.departAt, '2026-12-14T00:40:00', 'the bus leaves its first stop, not the stop that was asked about')
  assert.deepEqual(first.boarding.map(o => o.stationName), ['الجيزة', 'عبدالمنعم رياض', 'نادي السكة'])
  assert.equal(first.seatsLeft, 41, 'the count every station agreed on survives the merge')
})

test('two stations that disagree on the count give no count at all', () => {
  const merged = mergeSuperJetRows([
    ...parseSuperJetRows(payload(row({ id: 201662, seats: 41 })), '2026-12-13'),
    ...parseSuperJetRows(payload(row({ id: 201662, seats: 39, fromStation: 'الجيزة', fromStationId: 6 })), '2026-12-13')
  ])
  assert.equal(merged[0].seatsLeft, null)
  assert.equal(seatsLine(merged[0].seatsLeft, null), 'التوافر مش متأكد')
})

test('zero stays the operator own zero, and no arrival or duration is invented', () => {
  const merged = mergeSuperJetRows(parseSuperJetRows(payload(row({ seats: 0 })), '2026-12-13'))
  const cards = superJetTripCards(merged)
  assert.equal(cards[0].seatsLeft, 0)
  assert.equal(seatsLine(cards[0].seatsLeft, cards[0].seatsTotal), 'نفدت المقاعد')
  assert.equal(cards[0].id, 'superjet:197747')
  assert.equal(cards[0].arriveAt, null, 'the api publishes no arrival time')
  assert.equal(cards[0].durationMin, null, 'timeInMinutes is not a duration and is never read')
  assert.equal(cards[0].operator, 'superjet')
})

test('the window is thirty days and nothing outside it is read', () => {
  assert.equal(superJetWindowOpen('2026-12-12', '2026-12-12'), true)
  assert.equal(superJetWindowOpen('2027-01-11', '2026-12-12'), true)
  assert.equal(superJetWindowOpen('2027-01-12', '2026-12-12'), false)
  assert.equal(superJetWindowOpen('2026-12-11', '2026-12-12'), false, 'a past day is outside it')
  assert.equal(superJetWindowOpen('12/12/2026', '2026-12-12'), false)
})
