// Live intercity bus trips from the operators' own public endpoints.
//
// Verified 2026-12-08 ~19:25 EET, from a plain request with no cookie and no token:
//   GoBus     https://go-bus.com/api/getTrips?from=<station>&to=<station>&tripDate=dd/MM/yyyy
//             https://go-bus.com/api/regionsWithStations
//   High Jet  https://www.new.highjet-eg.com/api/trips.php?date=yyyy-mm-dd[&boarding_stop_id=&alighting_stop_id=]
//             https://www.new.highjet-eg.com/api/routes.php  /api/stops.php
//
// WHAT THIS MODULE WILL AND WILL NOT SAY
// - Neither operator sends Access-Control-Allow-Origin (ENR does, which is why trains are read
//   straight from the app). This relay exists because of that, and only that. It calls two fixed
//   hosts; every value it sends is rebuilt from a validated integer or a validated date, and no
//   caller-supplied URL is ever fetched.
// - GoBus answers a tripDate it cannot parse with the next hundred departures instead of an error.
//   So a GoBus trip is kept only when its own TripDateTime carries the date that was asked for.
//   A wrong date format there is a silent wrong answer, not a failure.
// - A fare comes only from the operator's own price field, and only when it is a positive number.
// - A seat count comes only from the operator's own remaining-seat field, and only when it is a
//   non-negative integer. Anything else is null, and the screen says «التوافر مش متأكد».
// - Intermediate stops with times are published by neither operator: GoBus publishes its stations
//   with addresses, High Jet publishes the stop order of a route with no times. Nothing here
//   invents a time for a stop.
// - Nothing is cached: a seat count read at 19:20 says nothing about 20:00, so every answer is
//   fetched per request and the caller is told when it was read.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
export const MAX_TRIPS = 200
const READ_TIMEOUT_MS = 15000

export const isIsoDate = value => ISO_DATE.test(String(value || ''))
const codeOf = value => (/^\d{1,6}$/.test(String(value ?? '')) ? String(value) : '')
// GoBus trip ids are longer than a station code (seven digits tonight), so they get their own check
// rather than being squeezed through the station one.
const tripIdOf = value => (/^\d{1,12}$/.test(String(value ?? '')) ? String(value) : '')
const dmyOf = iso => (isIsoDate(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '')
const text = value => String(value ?? '').trim()

// A fare is a positive number or it is nothing at all.
const positiveEgp = value => {
  const n = typeof value === 'string' ? Number(value.trim() || NaN) : Number(value)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}
// A seat count is a non-negative integer or it is nothing at all.
const seatsOrNull = value => (Number.isSafeInteger(value) && value >= 0 ? value : null)

// Clock arithmetic on a wall-clock string, done in UTC so no zone or DST rule can move it.
const addMinutes = (wallClock, minutes) => {
  if (!wallClock || !Number.isSafeInteger(minutes) || minutes <= 0) return null
  const base = new Date(`${wallClock}Z`)
  if (Number.isNaN(base.getTime())) return null
  base.setUTCMinutes(base.getUTCMinutes() + minutes)
  return base.toISOString().slice(0, 19)
}

export const BUS_OPERATORS = {
  gobus: {
    id: 'gobus',
    name: 'GoBus',
    site: 'https://go-bus.com',
    networkUrl: 'https://go-bus.com/api/regionsWithStations',
    tripsUrl: ({ from, to, date }) => `https://go-bus.com/api/getTrips?from=${from}&to=${to}&tripDate=${dmyOf(date)}`,
    seatsUrl: ({ tripDataId, tripSubDataId }) => `https://go-bus.com/api/getSeats?TripData_Id=${tripDataId}&TripSubData_Id=${tripSubDataId}`,
    bookUrl: ({ from, to }) => `https://go-bus.com/search?departureStation=${from}&arrivalStation=${to}&lang=ar`
  },
  highjet: {
    id: 'highjet',
    name: 'High Jet',
    site: 'https://www.new.highjet-eg.com',
    networkUrl: 'https://www.new.highjet-eg.com/api/routes.php',
    stopsUrl: 'https://www.new.highjet-eg.com/api/stops.php',
    tripsUrl: ({ from, to, date }) => `https://www.new.highjet-eg.com/api/trips.php?date=${date}${from ? `&boarding_stop_id=${from}` : ''}${to ? `&alighting_stop_id=${to}` : ''}`,
    bookUrl: ({ from, to, date }) => `https://www.new.highjet-eg.com/trips.html?from_stop_id=${from}&to_stop_id=${to}&date=${date}`
  }
}

export const isBusOperator = id => Object.prototype.hasOwnProperty.call(BUS_OPERATORS, id)

const minutesOf = hhmmss => {
  const [h, m] = String(hhmmss).split(':')
  return Number(h) * 60 + Number(m)
}
const minutesBetween = (from, to) => {
  if (!from || !to) return null
  const a = new Date(`${from}Z`)
  const b = new Date(`${to}Z`)
  const diff = Math.round((b.getTime() - a.getTime()) / 60000)
  return Number.isFinite(diff) && diff > 0 ? diff : null
}

// GoBus: an array of trips. Only the asked-for day survives, and a trip with no usable departure
// time is dropped rather than printed at a made-up hour.
export function normalizeGoBusTrips(payload, { date } = {}) {
  if (!Array.isArray(payload) || !isIsoDate(date)) return []
  const trips = []
  for (const row of payload) {
    const departAt = typeof row?.TripDateTime === 'string' ? row.TripDateTime.slice(0, 19) : ''
    if (!departAt.startsWith(date)) continue
    const durationMin = Number.isSafeInteger(row.TimeMinutes) && row.TimeMinutes > 0 ? row.TimeMinutes : null
    trips.push({
      id: `gobus:${row.TripData_Id}:${row.TripSubData_Id}`,
      operator: 'gobus',
      // The two ids the seat map is asked with, kept as integers so no caller has to parse them.
      tripDataId: Number.isSafeInteger(row.TripData_Id) ? row.TripData_Id : null,
      tripSubDataId: Number.isSafeInteger(row.TripSubData_Id) ? row.TripSubData_Id : null,
      departAt,
      arriveAt: addMinutes(departAt, durationMin),
      durationMin,
      className: text(row.TripServKind_NameA) || text(row.TripServKind_NameE) || null,
      fromName: text(row.TripOfficeFrom_NameA) || text(row.TripOfficeFrom_NameE),
      toName: text(row.TripOfficeTo_NameA) || text(row.TripOfficeTo_NameE),
      fareEgp: positiveEgp(row.TripPrice),
      fareRoundTripEgp: positiveEgp(row.TripPrice_GoCome),
      seatsLeft: seatsOrNull(row.RemainChairs),
      seatsTotal: seatsOrNull(row.TotalChairs),
      bookable: row.CanRes === 1
    })
    if (trips.length >= MAX_TRIPS) break
  }
  return trips.sort((a, b) => a.departAt.localeCompare(b.departAt))
}

// High Jet: {data:[...]}. Its own trip_date is checked against the asked-for day. The operator
// publishes no class name for a trip, so className stays null instead of being guessed from the
// route or from the seat-category surcharge names.
export function normalizeHighJetTrips(payload, { date } = {}) {
  const rows = Array.isArray(payload?.data) ? payload.data : []
  if (!isIsoDate(date)) return []
  const trips = []
  for (const row of rows) {
    const day = typeof row?.trip_date === 'string' ? row.trip_date.slice(0, 10) : ''
    if (day !== date) continue
    const departure = typeof row?.departure_time === 'string' ? row.departure_time.slice(0, 8) : ''
    if (!/^\d{2}:\d{2}:\d{2}$/.test(departure)) continue
    const departAt = `${date}T${departure}`
    const arrival = typeof row?.arrival_time === 'string' ? row.arrival_time.slice(0, 8) : ''
    // An arrival earlier than the departure is the next morning, not a negative trip.
    const arriveAt = /^\d{2}:\d{2}:\d{2}$/.test(arrival)
      ? (arrival > departure ? `${date}T${arrival}` : addMinutes(departAt, 24 * 60 - minutesOf(departure) + minutesOf(arrival)))
      : null
    trips.push({
      id: `highjet:${row.id}`,
      operator: 'highjet',
      routeId: Number.isSafeInteger(row.route_id) ? row.route_id : null,
      departAt,
      arriveAt,
      durationMin: minutesBetween(departAt, arriveAt),
      className: null,
      fromName: text(row.boarding_stop_name) || text(row.route_name),
      toName: text(row.alighting_stop_name) || '',
      fareEgp: positiveEgp(row.base_price),
      fareRoundTripEgp: positiveEgp(row.two_way_price),
      seatsLeft: seatsOrNull(row.available_seats),
      seatsTotal: null,
      bookable: text(row.status) === 'scheduled'
    })
    if (trips.length >= MAX_TRIPS) break
  }
  return trips.sort((a, b) => a.departAt.localeCompare(b.departAt))
}

// GoBus places are its own stations, each under the region its site groups it in, with the address
// the operator publishes. Nothing is renamed into the app's own vocabulary.
export function normalizeGoBusPlaces(payload) {
  if (!Array.isArray(payload)) return []
  const places = []
  for (const region of payload) {
    const regionName = text(region?.TripRegion_NameA) || text(region?.TripRegion_NameE)
    for (const station of Array.isArray(region?.Stations) ? region.Stations : []) {
      const id = codeOf(station?.Code)
      if (!id) continue
      places.push({
        id,
        name: text(station?.NameA) || text(station?.NameE),
        region: regionName,
        // Only the operator's own "show on the web" flag decides what it sells from here.
        sells: station?.IsShowFromWeb_Cust_From === true || station?.IsShowFromWeb_Cust_To === true
      })
    }
  }
  return places
}

// High Jet places are its stops, and each route keeps the order it published so the stations panel
// can show the route a trip runs on. Times are absent because the operator publishes none.
export function normalizeHighJetNetwork(routesPayload, stopsPayload) {
  const routes = Array.isArray(routesPayload?.data) ? routesPayload.data : []
  const stops = Array.isArray(stopsPayload?.data) ? stopsPayload.data : []
  const places = stops
    .map(stop => ({ id: codeOf(stop?.stop_id), name: text(stop?.stop_name) }))
    .filter(place => place.id && place.name)
  const routeList = routes.map(route => ({
    id: Number.isSafeInteger(route?.id) ? route.id : null,
    name: text(route?.name),
    stops: (Array.isArray(route?.stops) ? route.stops : [])
      .slice()
      .sort((a, b) => (a?.sequence_order ?? 0) - (b?.sequence_order ?? 0))
      .map(stop => ({
        name: text(stop?.stop_name),
        canBoard: stop?.can_board === true,
        canAlight: stop?.can_alight === true
      }))
  })).filter(route => route.id !== null && route.stops.length)
  return { places, routes: routeList }
}

async function readJson(url) {
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)' },
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    cache: 'no-store'
  })
  if (!response.ok) throw new Error(`upstream ${response.status}`)
  return response.json()
}

// The answer the screen needs: either trips with a provenance line, or a failure that carries the
// operator's own booking page so the person can still act.
export async function readBusTrips({ operator, from, to, date } = {}) {
  const op = BUS_OPERATORS[operator]
  const fromCode = codeOf(from)
  const toCode = codeOf(to)
  if (!op || !isIsoDate(date) || !fromCode || !toCode) return { ok: false, error: 'bad_request' }
  const url = op.tripsUrl({ from: fromCode, to: toCode, date })
  const bookUrl = op.bookUrl({ from: fromCode, to: toCode, date })
  try {
    const payload = await readJson(url)
    const trips = operator === 'gobus'
      ? normalizeGoBusTrips(payload, { date })
      : normalizeHighJetTrips(payload, { date })
    return {
      ok: true,
      operator,
      operatorName: op.name,
      date,
      source: url,
      siteUrl: op.site,
      bookUrl,
      readAt: new Date().toISOString(),
      trips
    }
  } catch {
    return { ok: false, error: 'upstream_unreachable', operator, operatorName: op.name, date, source: url, siteUrl: op.site, bookUrl }
  }
}

// GoBus's seat map for one trip: a row per seat with a number, a grid position and a price.
// The operator publishes no legend for its Status field, so a seat is called taken only when the
// answer carries a reservation id for it, free only when it carries none and the status is zero, and
// unknown otherwise. An unknown seat is never counted as free, and a missing seat list is a failure
// rather than an empty bus. Seat numbering starts at 1, and GoBus also sends a row 0 at grid 0/0 whose
// own TotalChairs for that trip is one less than the rows it sends: that row is the driver's seat, and
// counting it would overstate the bus by one.
export function normalizeGoBusSeats(payload) {
  if (!Array.isArray(payload) || !payload.length) return null
  const seats = []
  for (const row of payload) {
    if (!Number.isSafeInteger(row?.SeatNo) || row.SeatNo < 1) continue
    const reservation = Number.isSafeInteger(row?.ResID) ? row.ResID : 0
    const status = Number.isSafeInteger(row?.Status) ? row.Status : null
    const taken = reservation > 0 ? true : status === 0 ? false : null
    seats.push({
      no: row.SeatNo,
      row: Number.isSafeInteger(row.row) ? row.row : null,
      col: Number.isSafeInteger(row.col) ? row.col : null,
      // The operator draws its own bus from these two: PosX/PosY are the seat's pixel position in its layout, and they
      // were dropped here until 22 Dec 2026, which is why the screen could only print a count. Kept as read, null when
      // the answer does not carry them.
      x: Number.isFinite(row?.PosX) ? row.PosX : null,
      y: Number.isFinite(row?.PosY) ? row.PosY : null,
      priceEgp: positiveEgp(row?.SeatPrice),
      taken
    })
  }
  if (!seats.length) return null
  const countOf = state => seats.filter(seat => seat.taken === state).length
  return { seats, counts: { total: seats.length, free: countOf(false), taken: countOf(true), unknown: countOf(null) } }
}

// One trip's seat map, read on request. Nothing is cached: a seat that was free at 19:20 can be gone
// at 19:25, so the answer carries the time it was read and the caller is never given a stored one.
export async function readBusSeats({ operator, tripDataId, tripSubDataId } = {}) {
  const op = BUS_OPERATORS[operator]
  const dataId = tripIdOf(tripDataId)
  const subId = tripIdOf(tripSubDataId)
  if (!op || typeof op.seatsUrl !== 'function' || !dataId || !subId) return { ok: false, error: 'bad_request' }
  const url = op.seatsUrl({ tripDataId: dataId, tripSubDataId: subId })
  try {
    const map = normalizeGoBusSeats(await readJson(url))
    if (!map) return { ok: false, error: 'upstream_unreadable', operator, operatorName: op.name, source: url, siteUrl: op.site }
    return { ok: true, operator, operatorName: op.name, source: url, siteUrl: op.site, readAt: new Date().toISOString(), ...map }
  } catch {
    return { ok: false, error: 'upstream_unreachable', operator, operatorName: op.name, source: url, siteUrl: op.site }
  }
}

export async function readBusPlaces({ operator } = {}) {
  const op = BUS_OPERATORS[operator]
  if (!op) return { ok: false, error: 'bad_request' }
  try {
    if (operator === 'gobus') {
      const places = normalizeGoBusPlaces(await readJson(op.networkUrl))
      return { ok: true, operator, operatorName: op.name, source: op.networkUrl, siteUrl: op.site, readAt: new Date().toISOString(), places, routes: [] }
    }
    const [routesPayload, stopsPayload] = await Promise.all([readJson(op.networkUrl), readJson(op.stopsUrl)])
    const network = normalizeHighJetNetwork(routesPayload, stopsPayload)
    return { ok: true, operator, operatorName: op.name, source: op.networkUrl, siteUrl: op.site, readAt: new Date().toISOString(), ...network }
  } catch {
    return { ok: false, error: 'upstream_unreachable', operator, operatorName: op.name, source: op.networkUrl, siteUrl: op.site }
  }
}
