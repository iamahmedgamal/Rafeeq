import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  BUS_OPERATORS,
  normalizeGoBusPlaces,
  normalizeGoBusTrips,
  normalizeHighJetNetwork,
  normalizeHighJetTrips,
  readBusTrips
} from '../server/_liveBus.js'
import { busClasses, busRouteStops, fareLine, seatsLine } from '../src/utils/liveBusTrips.js'

const gobusRow = (over = {}) => ({
  TripData_Id: 3470540,
  TripSubData_Id: 21978380,
  TripDateTime: '2026-12-20T01:00:00',
  TripPrice: 550,
  RemainChairs: 49,
  TotalChairs: 49,
  TimeMinutes: 420,
  TripServKind_NameA: 'Super Go D',
  TripOfficeFrom_NameA: 'عبد المنعم رياض',
  TripOfficeTo_NameA: 'الغردقة',
  TripPrice_GoCome: 990,
  CanRes: 1,
  ...over
})

test('GoBus is asked in dd/MM/yyyy, because an ISO date there answers with the next hundred departures instead of that day', () => {
  const url = BUS_OPERATORS.gobus.tripsUrl({ from: '8', to: '1', date: '2026-12-20' })
  assert.match(url, /tripDate=20%2F12%2F2026|tripDate=20\/12\/2026/)
  assert.ok(!url.includes('tripDate=2026-12-20'))
})

test('a GoBus trip from another day never reaches the screen', () => {
  const payload = [gobusRow(), gobusRow({ TripDateTime: '2026-12-21T07:00:00', TripData_Id: 2 })]
  const trips = normalizeGoBusTrips(payload, { date: '2026-12-20' })
  assert.equal(trips.length, 1)
  assert.equal(trips[0].departAt, '2026-12-20T01:00:00')
})

test('a GoBus answer with no usable day is dropped whole rather than printed under the asked-for date', () => {
  assert.deepEqual(normalizeGoBusTrips([gobusRow({ TripDateTime: null })], { date: '2026-12-20' }), [])
  assert.deepEqual(normalizeGoBusTrips([gobusRow()], { date: 'not-a-date' }), [])
  assert.deepEqual(normalizeGoBusTrips({ error: 'x' }, { date: '2026-12-20' }), [])
})

test('GoBus fare, seats and arrival come only from its own fields', () => {
  const [trip] = normalizeGoBusTrips([gobusRow()], { date: '2026-12-20' })
  assert.equal(trip.fareEgp, 550)
  assert.equal(trip.fareRoundTripEgp, 990)
  assert.equal(trip.seatsLeft, 49)
  assert.equal(trip.seatsTotal, 49)
  assert.equal(trip.arriveAt, '2026-12-20T08:00:00')
  assert.equal(trip.durationMin, 420)
  assert.equal(trip.className, 'Super Go D')

  const [blank] = normalizeGoBusTrips([gobusRow({ TripPrice: 0, RemainChairs: null, TotalChairs: null, TimeMinutes: null })], { date: '2026-12-20' })
  assert.equal(blank.fareEgp, null)
  const [fractionalFare] = normalizeGoBusTrips([gobusRow({ TripPrice: 550.5 })], { date: '2026-12-20' })
  assert.equal(fractionalFare.fareEgp, null, 'a non-integer fare is not printed')
  assert.equal(blank.seatsLeft, null)
  assert.equal(blank.arriveAt, null)
})

test('High Jet keeps its own day, its own fare and invents no class name', () => {
  const payload = { data: [
    { id: 612, trip_date: '2026-12-10T00:00:00.000000Z', departure_time: '00:00:00', arrival_time: '06:00:00', route_name: 'cairo hurghada', route_id: 3, base_price: 425, available_seats: 45, status: 'scheduled' },
    { id: 613, trip_date: '2026-12-11T00:00:00.000000Z', departure_time: '09:00:00', arrival_time: '15:00:00', route_name: 'cairo hurghada', route_id: 3, base_price: 425, available_seats: 45, status: 'scheduled' }
  ] }
  const trips = normalizeHighJetTrips(payload, { date: '2026-12-10' })
  assert.equal(trips.length, 1)
  assert.equal(trips[0].fareEgp, 425)
  assert.equal(trips[0].seatsLeft, 45)
  assert.equal(trips[0].className, null)
  assert.equal(trips[0].durationMin, 360)
})

test('a High Jet arrival earlier than its departure is the next morning, not a negative trip', () => {
  const payload = { data: [{ id: 7, trip_date: '2026-12-10T00:00:00.000000Z', departure_time: '22:30:00', arrival_time: '04:30:00', base_price: 500, available_seats: 12, status: 'scheduled' }] }
  const [trip] = normalizeHighJetTrips(payload, { date: '2026-12-10' })
  assert.equal(trip.arriveAt, '2026-12-11T04:30:00')
  assert.equal(trip.durationMin, 360)
})

test('a seat count is printed only when the operator gave one, and zero is the operator own zero', () => {
  assert.equal(seatsLine(null), 'التوافر مش متأكد')
  assert.equal(seatsLine(undefined), 'التوافر مش متأكد')
  assert.equal(seatsLine(0, 49), 'نفدت المقاعد')
  assert.equal(seatsLine(1, 49), 'فاضل مقعد واحد من 49')
  assert.equal(seatsLine(12), 'فاضل 12 مقعد')
  assert.equal(fareLine(null), 'السعر مش متأكد')
  assert.equal(fareLine(550), '550 ج.م')
})

test('station lists keep the operator own names and regions, and sell flags are not invented', () => {
  const places = normalizeGoBusPlaces([{ TripRegion_NameA: 'القاهرة', Stations: [
    { Code: 8, NameA: 'عبد المنعم رياض', NameE: 'Tahrir', IsShowFromWeb_Cust_From: true },
    { Code: 615, NameA: 'هايبر وان', IsShowFromWeb_Cust_From: false, IsShowFromWeb_Cust_To: false }
  ] }])
  assert.equal(places.length, 2)
  assert.equal(places[0].region, 'القاهرة')
  assert.equal(places[0].sells, true)
  assert.equal(places[1].sells, false)
})

test('High Jet routes keep the published stop order and carry no invented stop time', () => {
  const { places, routes } = normalizeHighJetNetwork(
    { data: [{ id: 3, name: 'cairo hurghada', stops: [
      { stop_id: 5, stop_name: 'nasr city', sequence_order: 3, can_board: true, can_alight: false },
      { stop_id: 7, stop_name: 'qulalli', sequence_order: 1, can_board: true, can_alight: false },
      { stop_id: 4, stop_name: 'ghareb', sequence_order: 4, can_board: true, can_alight: true }
    ] }] },
    { data: [{ stop_id: 7, stop_name: 'qulalli' }, { stop_id: 4, stop_name: 'ghareb' }] }
  )
  assert.deepEqual(places.map(p => p.name), ['qulalli', 'ghareb'])
  assert.deepEqual(routes[0].stops.map(s => s.name), ['qulalli', 'nasr city', 'ghareb'])
  assert.ok(!('time' in routes[0].stops[0]))
  assert.equal(busRouteStops(routes, 3).length, 3)
  assert.deepEqual(busRouteStops(routes, 999), [])
})

test('the relay refuses an operator it does not know before it fetches anything', async () => {
  assert.deepEqual(await readBusTrips({ operator: 'bluebus', from: '1', to: '2', date: '2026-12-20' }), { ok: false, error: 'bad_request' })
  assert.deepEqual(await readBusTrips({ operator: 'gobus', from: '8', to: '1', date: '2026-12-20; DROP' }), { ok: false, error: 'bad_request' })
  assert.deepEqual(await readBusTrips({ operator: 'gobus', from: '8', to: '1x', date: '2026-12-20' }), { ok: false, error: 'bad_request' })
})

test('the bus screen reads through the relay and has one uncertain word for everything it does not know', () => {
  const src = fs.readFileSync(new URL('../src/components/BusLiveTrips.jsx', import.meta.url), 'utf8')
  assert.match(src, /from '\.\.\/utils\/liveBusTrips'/)
  assert.match(src, /seatsLine\(trip\.seatsLeft, trip\.seatsTotal\)/)
  assert.match(src, /fareLine\(trip\.fareEgp\)/)
  assert.match(src, /مفيش رحلات ظاهرة بالشكل ده/)
  // A station the operator lists but does not sell from online is explained, not hidden.
  assert.match(src, /bus-live-unsold/)
  assert.match(src, /مش بتعرض البيع منها أونلاين/)
  const util = fs.readFileSync(new URL('../src/utils/liveBusTrips.js', import.meta.url), 'utf8')
  assert.match(util, /التوافر مش متأكد/)
  assert.match(util, /Distribusion/)
  assert.match(util, /5900/)
  assert.ok(busClasses([{ className: 'Super Go D' }, { className: 'Royal' }, { className: 'Super Go D' }, { className: null }]).join('|') === 'Super Go D|Royal')
})
