// Live intercity bus trips, read through our own relay (api/transit.js -> server/_liveBus.js).
//
// GoBus and High Jet both answer with no token, but neither sends Access-Control-Allow-Origin, so a
// WebView fetch cannot read them. The relay exists for that one reason and nothing else.
//
// WHAT THIS MODULE WILL AND WILL NOT SAY
// - A trip, a fare or a seat count is only ever what the operator's own endpoint returned for the
//   route and the day that was asked for. The relay re-checks the day; this module re-checks it too.
// - A seat count of zero is «نفدت المقاعد» because the operator said zero, not because a trip was
//   missing from the answer. A trip missing from the answer is «التوافر مش متأكد».
// - No count is ever cached here. Every call is a fresh read and carries the time it was read.
// - Blue Bus sells on Distribusion's white-label engine, which only answers with the carrier's own
//   retailer number — a number that belongs to the carrier, not to us, and that this app never sends
//   (see sourceQuery.js). The public-sector companies (East Delta, West Delta, Upper Egypt) book
//   through the «سهل» app and 5900, White Bus and Golden Horse publish no public reading endpoint.
//   They are handoffs with no numbers attached.
// - Super Jet answers on its OWN api and sends `Access-Control-Allow-Origin: *`, so it is read here
//   directly with no relay. It is the one operator whose unit is a STATION pair: one city pair is
//   several calls, the same bus answers from several boarding stations, and the answers are merged.

import { apiUrl } from './apiBase.js'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const codeOf = value => (/^\d{1,6}$/.test(String(value ?? '')) ? String(value) : '')
// A trip id is longer than a station code, so it is checked on its own terms.
const tripIdOf = value => (/^\d{1,12}$/.test(String(value ?? '')) ? String(value) : '')

// Operators we can read live, in the order the section shows them.
export const BUS_LIVE_OPERATORS = [
  // Only GoBus publishes a seat map. High Jet's endpoint has no seat list, so it is not offered one
  // here rather than being offered a button that can only fail.
  { id: 'gobus', name: 'GoBus', nameAr: 'جوباص', site: 'https://go-bus.com', seatMap: true },
  { id: 'highjet', name: 'High Jet', nameAr: 'هاي جيت', site: 'https://www.new.highjet-eg.com', seatMap: false },
  // Super Jet: third in the live order, read from its own api with no relay and no account. No public
  // seat map (trip-details answers 401), so the button is not offered rather than offered and failing.
  { id: 'superjet', name: 'Super Jet', nameAr: 'سوبر جيت', site: 'https://superjet-eg.com', seatMap: false, direct: true }
]

// Operators with no readable source. Each one keeps the official page a person can act on.
export const BUS_HANDOFFS = [
  {
    id: 'bluebus',
    nameAr: 'بلو باص',
    whyAr: 'محرك حجزها ما بيردش غير برقم شريك الشركة نفسها، والرقم ده مش بتاعنا ومش بنبعته، فمفيش قراءة مباشرة للأسعار أو المقاعد',
    bookUrl: 'https://booking.bluebus.com.eg',
    bookLabelAr: 'موقع بلو باص للحجز'
  },
  {
    id: 'whitebus',
    nameAr: 'وايت باص',
    whyAr: 'ملهاش واجهة برمجية عامة للحجز أو المقاعد، فالرحلات والأسعار الحية مش متاحة هنا',
    bookUrl: 'https://whitebusegypt.com',
    bookLabelAr: 'موقع وايت باص للحجز'
  },
  {
    id: 'goldenhorse',
    nameAr: 'الحصان الذهبي',
    whyAr: 'ملهاش واجهة برمجية عامة للحجز أو المقاعد، فالرحلات والأسعار الحية مش متاحة هنا',
    bookUrl: 'https://goldenhorse-eg.com/',
    bookLabelAr: 'موقع الحصان الذهبي للحجز'
  },
  {
    id: 'public-sector',
    nameAr: 'الصعيد · شرق الدلتا · غرب الدلتا',
    whyAr: 'الحجز عندهم على تطبيق «سهل» والخط الساخن 5900، ومفيش قراءة مباشرة لأسعارهم أو مقاعدهم',
    bookUrl: 'tel:5900',
    bookLabelAr: 'الخط الساخن 5900'
  }
]

export function busPlacesUrl(operator) {
  return apiUrl(`/api/transit?op=bus_places&operator=${encodeURIComponent(String(operator || ''))}`)
}

export function busTripsUrl({ operator, from, to, date }) {
  const params = new URLSearchParams({ op: 'bus_trips', operator: String(operator || ''), from: String(from || ''), to: String(to || ''), date: String(date || '') })
  return apiUrl(`/api/transit?${params.toString()}`)
}

export function busSeatsUrl({ operator, tripDataId, tripSubDataId }) {
  const params = new URLSearchParams({ op: 'bus_seats', operator: String(operator || ''), tripDataId: String(tripDataId ?? ''), tripSubDataId: String(tripSubDataId ?? '') })
  return apiUrl(`/api/transit?${params.toString()}`)
}

// ── Super Jet: read directly from the operator's own api ──────────────────────────────────────────
// Its two public GETs answer with `Access-Control-Allow-Origin: *`, so this one needs no relay: the
// browser reads the operator itself. That is also why it is the only operator whose unit is a STATION
// pair — one city pair is several calls, the same bus answers from several boarding stations with the
// same trip id and a different hour, and the answers are merged before anything is shown.
export const SUPERJET_BASE = 'https://superjet-eg.com/api'
export const SUPERJET_WINDOW_DAYS = 30
export const SUPERJET_MAX_PAIRS = 20
export const SUPERJET_PACE_MS = 1200

const superJetCitiesUrl = () => `${SUPERJET_BASE}/cities`
const superJetSearchUrl = (fromStationId, toStationId, date) =>
  `${SUPERJET_BASE}/booking/search-trips?station_from_id=${encodeURIComponent(fromStationId)}` +
  `&station_to_id=${encodeURIComponent(toStationId)}&date=${encodeURIComponent(date)}`

export const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())

const intOrNull = value => {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isSafeInteger(n) && n >= 0 ? n : null
}
const positiveOrNull = value => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

// Past the published window the operator answers zero, which would read like a dead line. The window is
// checked here so a closed window is never shown as "no trips today".
export function superJetWindowOpen(date, today = cairoToday()) {
  if (!ISO_DATE.test(String(date || ''))) return false
  const day = Date.parse(`${date}T00:00:00Z`)
  const start = Date.parse(`${today}T00:00:00Z`)
  if (!Number.isFinite(day) || !Number.isFinite(start)) return false
  const days = Math.round((day - start) / 86400000)
  return days >= 0 && days <= SUPERJET_WINDOW_DAYS
}

export const superJetCitiesOf = payload => {
  const rows = Array.isArray(payload?.data) ? payload.data : []
  const out = []
  for (const row of rows) {
    const id = String(row?.id ?? '')
    const name = String(row?.name ?? '')
    if (!id || !name) continue
    const stations = (Array.isArray(row?.stations) ? row.stations : [])
      .map(station => ({ id: String(station?.id ?? ''), name: String(station?.name ?? '') }))
      .filter(station => station.id && station.name)
    if (stations.length) out.push({ id, name, stations })
  }
  return out
}

// القاهرة has 14 stations; asking one station per city answered zero from المطار and رمسيس while
// عبدالمنعم رياض answered three trips. Every pair is asked, in the operator's own order, capped because
// each pair is one call with a pause after it.
export function superJetStationPairs(cities, fromCityId, toCityId, maxPairs = SUPERJET_MAX_PAIRS) {
  const from = (cities || []).find(city => city.id === String(fromCityId ?? ''))
  const to = (cities || []).find(city => city.id === String(toCityId ?? ''))
  if (!from || !to || from.id === to.id) return []
  const pairs = []
  for (const a of from.stations) {
    for (const b of to.stations) {
      if (pairs.length >= maxPairs) return pairs
      pairs.push({ fromStationId: a.id, fromStation: a.name, toStationId: b.id, toStation: b.name })
    }
  }
  return pairs
}

// One answer -> one entry per row (one boarding station each). A row with no hour, or for another day, is
// dropped instead of printed at a made-up time. timeInMinutes is never read: it is 15 for القاهرة→شرم and
// 60 for القاهرة→الإسكندرية, so it is not a duration. status=false is the station-rejected answer.
export function parseSuperJetRows(payload, date, pair = {}) {
  if (!payload || payload.status === false) return []
  const rows = Array.isArray(payload.data) ? payload.data : []
  const out = []
  for (const row of rows) {
    const tripId = String(row?.id ?? '')
    const raw = String(row?.tripTime ?? '').trim().replace(' ', 'T')
    if (!tripId || raw.length < 16) continue
    const departAt = raw.slice(0, 16) + (raw.length === 16 ? ':00' : raw.slice(16, 19))
    if (!departAt.startsWith(date)) continue
    const tripDate = String(row?.tripDate ?? '')
    if (tripDate && tripDate !== date) continue
    const seats = intOrNull(row?.available_seats)
    const fare = positiveOrNull(row?.price)
    out.push({
      tripId,
      date,
      departAt,
      className: String(row?.degree ?? row?.bus_type ?? '').trim() || null,
      degreeId: String(row?.degree_id ?? ''),
      busType: String(row?.bus_type ?? ''),
      fareEgp: fare,
      roundTripEgp: positiveOrNull(row?.round_price),
      fromCity: String(row?.fromCity ?? ''),
      toCity: String(row?.toCity ?? ''),
      toStation: String(row?.toStation ?? pair.toStation ?? ''),
      toStationId: String(row?.to_station_id ?? pair.toStationId ?? ''),
      seatsLeft: seats,
      boarding: [{
        stationId: String(row?.from_station_id ?? pair.fromStationId ?? ''),
        stationName: String(row?.fromStation ?? pair.fromStation ?? ''),
        departAt,
        seatsLeft: seats,
        fareEgp: fare
      }]
    })
  }
  return out
}

// Several station pairs -> one entry per trip id, boarding stations as a list sorted by hour, the trip
// departing at its earliest stop. A count survives only when every boarding station of that bus agreed:
// two answers that disagree is not a number this module picks a winner for, so it is null and the screen
// says «التوافر مش متأكد». Zero stays the operator's own zero, which the screen prints «نفدت المقاعد».
export function mergeSuperJetRows(rows = []) {
  const byTrip = new Map()
  for (const row of rows) {
    if (!byTrip.has(row.tripId)) byTrip.set(row.tripId, [])
    byTrip.get(row.tripId).push(row)
  }
  const merged = []
  for (const [tripId, group] of byTrip) {
    const boarding = group.flatMap(row => row.boarding).sort((a, b) => a.departAt.localeCompare(b.departAt))
    const seen = new Set()
    const unique = []
    for (const option of boarding) {
      const key = option.stationId || option.departAt
      if (seen.has(key)) continue
      seen.add(key)
      unique.push(option)
    }
    const counts = [...new Set(unique.map(option => option.seatsLeft).filter(count => count !== null && count !== undefined))]
    const first = group[0]
    merged.push({
      ...first,
      tripId,
      seatsLeft: counts.length === 1 ? counts[0] : null,
      boarding: unique,
      departAt: unique[0]?.departAt ?? first.departAt,
      fromStation: unique[0]?.stationName ?? '',
      fareEgp: unique[0]?.fareEgp ?? first.fareEgp
    })
  }
  return merged.sort((a, b) => String(a.departAt).localeCompare(String(b.departAt)))
}

// The cards the screen renders: one per bus, at the hour it leaves its first stop, no arrival and no
// duration invented, and the boarding stations kept so a person can see where the bus actually stops.
export const superJetTripCards = (merged = []) => merged.map(trip => ({
  id: `superjet:${trip.tripId}`,
  operator: 'superjet',
  departAt: trip.departAt,
  arriveAt: null,
  durationMin: null,
  className: trip.className,
  fromName: trip.fromStation,
  toName: trip.toStation,
  fareEgp: trip.fareEgp,
  seatsLeft: trip.seatsLeft,
  seatsTotal: null,
  boarding: trip.boarding
}))

let superJetCitiesCache = { at: 0, cities: [] }

async function superJetCities({ signal } = {}) {
  const now = Date.now()
  if (superJetCitiesCache.cities.length && now - superJetCitiesCache.at < 60 * 60 * 1000) return superJetCitiesCache.cities
  const response = await fetch(superJetCitiesUrl(), { signal, headers: { accept: 'application/json' } }).catch(() => null)
  if (!response || !response.ok) return superJetCitiesCache.cities
  const body = await response.json().catch(() => null)
  const cities = superJetCitiesOf(body)
  if (cities.length) superJetCitiesCache = { at: now, cities }
  return cities
}

// The catalogue does not change during a search, so it is kept for an hour. The trips never are: every
// call is a fresh read that carries the moment it was read.
export async function fetchSuperJetPlaces({ signal } = {}) {
  const cities = await superJetCities({ signal })
  if (!cities.length) return { state: 'error' }
  return {
    state: 'ok',
    places: cities.map(city => ({ id: city.id, name: city.name, region: null })),
    routes: [],
    readAt: new Date().toISOString(),
    source: superJetCitiesUrl()
  }
}

export async function fetchSuperJetTrips({ fromCityId, toCityId, date, signal } = {}) {
  if (!ISO_DATE.test(String(date || ''))) return { state: 'error', reason: 'bad_request' }
  if (!superJetWindowOpen(date)) return { state: 'ok', operator: 'superjet', date, trips: [], windowClosed: true }
  const cities = await superJetCities({ signal })
  const pairs = superJetStationPairs(cities, fromCityId, toCityId)
  if (!pairs.length) return { state: 'error', reason: 'bad_request' }
  const rows = []
  let answered = false
  for (const [index, pair] of pairs.entries()) {
    if (index > 0) await new Promise(resolve => setTimeout(resolve, SUPERJET_PACE_MS))
    if (signal?.aborted) return { state: 'error', reason: 'aborted' }
    const response = await fetch(superJetSearchUrl(pair.fromStationId, pair.toStationId, date), { signal, headers: { accept: 'application/json' } }).catch(() => null)
    if (!response || !response.ok) continue
    const body = await response.json().catch(() => null)
    if (!body) continue
    answered = true
    rows.push(...parseSuperJetRows(body, date, pair))
  }
  // One station that failed does not empty the board; every station failing is a failure, not an empty route.
  if (!answered) return { state: 'error', reason: 'unreachable' }
  return {
    state: 'ok',
    operator: 'superjet',
    date,
    trips: superJetTripCards(mergeSuperJetRows(rows)),
    readAt: new Date().toISOString(),
    source: superJetSearchUrl(pairs[0].fromStationId, pairs[0].toStationId, date),
    bookUrl: 'https://superjet-eg.com',
    siteUrl: 'https://superjet-eg.com'
  }
}

const readJson = async (url, signal) => {
  const response = await fetch(url, { signal, headers: { accept: 'application/json' } })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body || body.ok !== true) return null
  return body
}

// The operator's own station list for the two pickers. Cached on the server for an hour because a
// station list does not change during a trip search; the trips themselves are never cached.
export async function fetchBusPlaces(operator, { signal } = {}) {
  if (!BUS_LIVE_OPERATORS.some(op => op.id === operator)) return { state: 'error' }
  if (operator === 'superjet') return fetchSuperJetPlaces({ signal })
  const body = await readJson(busPlacesUrl(operator), signal).catch(() => null)
  if (!body) return { state: 'error' }
  return { state: 'ok', places: Array.isArray(body.places) ? body.places : [], routes: Array.isArray(body.routes) ? body.routes : [], readAt: body.readAt, source: body.source }
}

// One fresh read for one route and one day. `state` is 'ok' with the trips that came back (which may
// be none), or 'error' when the operator's answer could not be read at all.
export async function fetchBusTrips({ operator, from, to, date, signal } = {}) {
  // Super Jet's picker holds cities, not stations: its own api takes station ids, so the pair expansion
  // happens in fetchSuperJetTrips. Every other operator reads one station pair per call.
  if (operator === 'superjet') return fetchSuperJetTrips({ fromCityId: from, toCityId: to, date, signal })
  const fromCode = codeOf(from)
  const toCode = codeOf(to)
  if (!BUS_LIVE_OPERATORS.some(op => op.id === operator) || !ISO_DATE.test(String(date || '')) || !fromCode || !toCode) {
    return { state: 'error', reason: 'bad_request' }
  }
  const body = await readJson(busTripsUrl({ operator, from: fromCode, to: toCode, date }), signal).catch(() => null)
  if (!body) return { state: 'error', reason: 'unreachable' }
  const trips = (Array.isArray(body.trips) ? body.trips : [])
    // Belt and braces: the relay already dropped other days, and this makes the promise local.
    .filter(trip => typeof trip?.departAt === 'string' && trip.departAt.startsWith(date))
  return { state: 'ok', operator: body.operator, date: body.date, trips, readAt: body.readAt, source: body.source, bookUrl: body.bookUrl, siteUrl: body.siteUrl }
}

// One trip's seat map, asked for when the person taps. Never on mount and never on a timer: a count
// nobody asked for is a count that is already old by the time it is read.
export async function fetchBusSeats({ operator, tripDataId, tripSubDataId, signal } = {}) {
  const dataId = tripIdOf(tripDataId)
  const subId = tripIdOf(tripSubDataId)
  if (!BUS_LIVE_OPERATORS.some(op => op.id === operator && op.seatMap) || !dataId || !subId) return { state: 'error', reason: 'bad_request' }
  const body = await readJson(busSeatsUrl({ operator, tripDataId: dataId, tripSubDataId: subId }), signal).catch(() => null)
  if (!body) return { state: 'error', reason: 'unreachable' }
  const counts = body.counts || {}
  const int = value => (Number.isSafeInteger(value) && value >= 0 ? value : null)
  return {
    state: 'ok',
    operator: body.operator,
    seats: Array.isArray(body.seats) ? body.seats : [],
    counts: { total: int(counts.total), free: int(counts.free), taken: int(counts.taken), unknown: int(counts.unknown) },
    readAt: body.readAt,
    source: body.source,
    siteUrl: body.siteUrl
  }
}

// The seat map in words. Only what the operator's own answer carried is printed; a seat whose state
// the operator did not make clear is counted as unclear, never as free, and «نفدت المقاعد» needs a
// real zero with no unclear seat standing in the way.
export const seatCountsLine = ({ free, taken, unknown, total } = {}, lang = 'ar') => {
  const en = String(lang || 'ar').toLowerCase().startsWith('en')
  const has = value => Number.isSafeInteger(value) && value >= 0
  if (!has(free) && !has(taken) && !has(unknown)) return en ? 'Availability is not confirmed' : 'التوافر مش متأكد'
  const unclear = has(unknown) && unknown > 0
  if (has(free) && free === 0 && !unclear) return en ? 'Sold out' : 'نفدت المقاعد'
  const parts = []
  if (has(free)) parts.push(en ? `${free} ${free === 1 ? 'seat' : 'seats'} left` : (free === 1 ? 'فاضل مقعد واحد' : `فاضل ${free} مقعد`))
  if (has(taken)) parts.push(en ? `${taken} booked` : `${taken} محجوز`)
  if (unclear) parts.push(en ? `${unknown} seats in an unclear state` : `${unknown} مقعد حالتهم مش واضحة`)
  const of = has(total) && total > 0 ? (en ? ` of ${total}` : ` من ${total}`) : ''
  return parts.join(' · ') + of
}

// A count is printed only when the operator said it. Zero is the operator's own zero, not an absence.
export const seatsLine = (left, total, lang = 'ar') => {
  const en = String(lang || 'ar').toLowerCase().startsWith('en')
  if (!Number.isSafeInteger(left) || left < 0) return en ? 'Availability is not confirmed' : 'التوافر مش متأكد'
  if (left === 0) return en ? 'Sold out' : 'نفدت المقاعد'
  if (en) {
    const seats = `${left} ${left === 1 ? 'seat' : 'seats'} left`
    return Number.isSafeInteger(total) && total > 0 ? `${seats} of ${total}` : seats
  }
  const word = left === 1 ? 'مقعد واحد' : left === 2 ? 'مقعدين' : left <= 10 ? `${left} مقاعد` : `${left} مقعد`
  return Number.isSafeInteger(total) && total > 0 ? `فاضل ${word} من ${total}` : `فاضل ${word}`
}
// A fare is printed only when the operator's own field carried a positive number.
export const fareLine = value => (Number.isFinite(value) && value > 0 ? `${value} ج.م` : 'السعر مش متأكد')

// The classes the operator itself names, in the order they first appear.
export function busClasses(trips = []) {
  const seen = []
  for (const trip of trips) {
    const name = typeof trip?.className === 'string' ? trip.className.trim() : ''
    if (name && !seen.includes(name)) seen.push(name)
  }
  return seen
}

// The route's published stop order for a trip, when the operator publishes one.
export function busRouteStops(routes = [], routeId) {
  const route = routes.find(row => row && row.id === routeId)
  return route && Array.isArray(route.stops) ? route.stops : []
}
