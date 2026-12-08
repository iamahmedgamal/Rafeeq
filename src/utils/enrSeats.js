// Live seat counts from the official ENR booking site (obs.enr.gov.eg).
// Verified 2026-12-08: the search endpoint answers with no cookie and no token, and sends
// Access-Control-Allow-Origin: *, so the app calls it directly with no relay of our own.
//
// WHAT THIS MODULE WILL AND WILL NOT SAY
// - A class count only ever comes from params.seatCount summed per coachClass in the answer.
// - A returned total of 0 is «مكتمل»: train 2006 CAIRO->LUXOR on 2026-12-12 comes back with
//   AC 2: 0 and the API still lists the train, so zero is proven, not inferred.
// - A train absent from the answer is «مالقيناش القطار ده على الحجز في التاريخ ده». We never claim
//   sold out from absence: an empty answer means the train is not offered on that route and date
//   (not on sale yet, not running that day, or nothing returned for the route at all).
// - No count is ever cached. Any failure returns state 'error' and the screen shows «—» plus the link.
// - The count is per segment, not per train: train 1902 on 2026-12-12 is AC 2 = 5 to LUXOR and
//   AC 2 = 43 to ASWAN. The request must carry the exact from/to the person is asking about.

import { enrStationId } from '../data/enrStations.js'

const SEARCH_URL = 'https://obs.enr.gov.eg/api/v1/tickets/search'
const TIMEOUT_MS = 20000

export const ENR_SEATS_SOURCE = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'

// The official page for a route and date. It takes station NAMES; adding &trainNumber= breaks the page.
export function enrRouteLink({ from, to, date }) {
  const fromStation = enrStationId(from)
  const toStation = enrStationId(to)
  if (!fromStation || !toStation) return ENR_SEATS_SOURCE
  const back = new Date(`${date}T00:00:00Z`)
  back.setUTCDate(back.getUTCDate() + 1)
  const query = new URLSearchParams({
    from: fromStation.en,
    to: toStation.en,
    trip: 'oneway',
    departure: date,
    back: back.toISOString().slice(0, 10),
  })
  return `${ENR_SEATS_SOURCE}?${query.toString()}`
}

// The app writes some numbers with a class word attached («2030 تالجو»); the booking engine wants digits.
export function enrTrainNumber(value) {
  const match = String(value ?? '').match(/\d{1,5}/)
  return match ? match[0] : ''
}

// Pure: turn one /api/v1/tickets/search answer into the four states the screen can show.
export function parseEnrSeats(routes, trainNumber) {
  if (!Array.isArray(routes)) return { state: 'error', reason: 'not an array' }
  if (routes.length === 0) return { state: 'not_found' }
  const step = routes[0]?.steps?.[0]
  const coaches = step?.train?.servicePoints
  if (!Array.isArray(coaches)) return { state: 'error', reason: 'unexpected shape' }
  // Guard: never print a number for a train we did not ask about.
  if (String(step.train?.name ?? '').trim() !== String(trainNumber).trim()) return { state: 'error', reason: 'train mismatch' }

  const byClass = new Map()
  for (const coach of coaches) {
    const name = coach?.coachClass?.shortName
    if (!name) continue
    const seats = Number(coach?.params?.seatCount)
    if (!Number.isFinite(seats)) return { state: 'error', reason: 'bad seatCount' }
    const row = byClass.get(name) || { name, seats: 0, price: null }
    row.seats += seats
    if (row.price === null) {
      const raw = Number(routes[0]?.classesCostMap?.[coach.coachClass.id])
      row.price = Number.isFinite(raw) ? raw / 100 : null // classesCostMap is in piastres
    }
    byClass.set(name, row)
  }
  const classes = [...byClass.values()].sort((a, b) => b.seats - a.seats)
  if (!classes.length) return { state: 'error', reason: 'no classes' }
  return { state: 'ok', classes, total: classes.reduce((sum, row) => sum + row.seats, 0) }
}

// One train, one segment, one date. No cache, no retry loop, no background sweep.
export async function fetchEnrSeats({ from, to, trainNumber, date }) {
  const fromStation = enrStationId(from)
  const toStation = enrStationId(to)
  const readAt = new Date()
  const link = enrRouteLink({ from, to, date })
  if (!fromStation || !toStation) return { state: 'unlinked', readAt, link }

  const query = new URLSearchParams({
    from: fromStation.id,
    to: toStation.id,
    trainNumber: String(trainNumber),
    departureDate: date,
    transfers: 'false',
    with_reservations: 'true',
    without_reservations: 'false',
    skip_places_information: 'true',
    project: 'enr',
  })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(`${SEARCH_URL}?${query.toString()}`, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!response.ok) return { state: 'error', reason: `HTTP ${response.status}`, readAt, link }
    const parsed = parseEnrSeats(await response.json(), trainNumber)
    return { ...parsed, readAt, link }
  } catch (error) {
    return { state: 'error', reason: String(error?.name || error), readAt, link }
  } finally {
    clearTimeout(timer)
  }
}
