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
