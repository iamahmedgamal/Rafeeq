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
// - Blue Bus and Super Jet sell on Distribusion's white-label engine and the public-sector companies
//   (East Delta, West Delta, Upper Egypt) sell only through the «سهل» app and 5900. There is nothing
//   to read for them, so they are handoffs with no numbers attached.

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
  { id: 'highjet', name: 'High Jet', nameAr: 'هاي جيت', site: 'https://www.new.highjet-eg.com', seatMap: false }
]

// Operators with no readable source. Each one keeps the official page a person can act on.
export const BUS_HANDOFFS = [
  {
    id: 'superjet',
    nameAr: 'سوبر جيت',
    whyAr: 'موقعها بيحوّل على محرك حجز Distribusion، والـAPI بتاعه مقفول علينا',
    bookUrl: 'https://superjet.com.eg',
    bookLabelAr: 'موقع سوبر جيت الرسمي'
  },
  {
    id: 'bluebus',
    nameAr: 'بلو باص',
    whyAr: 'نفس محرك Distribusion، فمفيش قراءة مباشرة للأسعار أو المقاعد',
    bookUrl: 'https://booking.bluebus.com.eg',
    bookLabelAr: 'موقع بلو باص للحجز'
  },
  {
    id: 'public-sector',
    nameAr: 'الصعيد · شرق الدلتا · غرب الدلتا',
    whyAr: 'الحجز عندهم على تطبيق «سهل» والخط الساخن 5900، ومفيش موقع حجز عام نقراه',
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
  const body = await readJson(busPlacesUrl(operator), signal).catch(() => null)
  if (!body) return { state: 'error' }
  return { state: 'ok', places: Array.isArray(body.places) ? body.places : [], routes: Array.isArray(body.routes) ? body.routes : [], readAt: body.readAt, source: body.source }
}

// One fresh read for one route and one day. `state` is 'ok' with the trips that came back (which may
// be none), or 'error' when the operator's answer could not be read at all.
export async function fetchBusTrips({ operator, from, to, date, signal } = {}) {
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
export const seatCountsLine = ({ free, taken, unknown, total } = {}) => {
  const has = value => Number.isSafeInteger(value) && value >= 0
  if (!has(free) && !has(taken) && !has(unknown)) return 'التوافر مش متأكد'
  const unclear = has(unknown) && unknown > 0
  if (has(free) && free === 0 && !unclear) return 'نفدت المقاعد'
  const parts = []
  if (has(free)) parts.push(free === 1 ? 'فاضل مقعد واحد' : `فاضل ${free} مقعد`)
  if (has(taken)) parts.push(`${taken} محجوز`)
  if (unclear) parts.push(`${unknown} مقعد حالتهم مش واضحة`)
  const of = has(total) && total > 0 ? ` من ${total}` : ''
  return parts.join(' · ') + of
}

// A count is printed only when the operator said it. Zero is the operator's own zero, not an absence.
export const seatsLine = (left, total) => {
  if (!Number.isSafeInteger(left) || left < 0) return 'التوافر مش متأكد'
  if (left === 0) return 'نفدت المقاعد'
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
