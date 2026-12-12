// Live seat counts from the official ENR booking site (obs.enr.gov.eg).
// Verified 2026-12-08: the search endpoint answers with no cookie and no token, and sends
// Access-Control-Allow-Origin: *, so the app calls it directly with no relay of our own.
//
// WHAT THIS MODULE WILL AND WILL NOT SAY
// - A class count only ever comes from params.seatCount summed per coachClass in the answer, and only
//   when every value is a non-negative integer that cannot overflow the sum.
// - A returned total of 0 is «التذاكر نفدت»: train 2006 CAIRO->LUXOR on 2026-12-12 comes back with
//   AC 2: 0 and the API still lists the train, so zero is proven, not inferred.
// - Before any of that, the answer must be the one we asked for: same train, same two stations, same
//   date. Anything else is «التوافر مش متأكد», never a number borrowed from another journey.
// - A train absent from the answer is «التوافر مش متأكد» too. We never claim sold out from absence:
//   an empty answer means the train is not offered on that route and date (not on sale yet, not
//   running that day, or nothing returned for the route at all).
// - No count is ever cached. Any failure returns state 'error' and the screen keeps the official link.
// - The count is per segment, not per train: train 1902 on 2026-12-12 is AC 2 = 5 to LUXOR and
//   AC 2 = 43 to ASWAN. The request must carry the exact from/to the person is asking about.

import { ENR_STATIONS, enrStationId, isEnrZoneOnly } from '../data/enrStations.js'
import { dmyToIso, isoToDmy } from './dateFormat.js'

const SEARCH_URL = 'https://obs.enr.gov.eg/api/v1/tickets/search'
const TIMEOUT_MS = 20000

export const ENR_SEATS_SOURCE = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'

// A date we can ask about: it must survive the app's own dd/mm/yyyy round trip.
const validDate = value => Boolean(value && dmyToIso(isoToDmy(value)) === value)
// The portal prints Arabic-Indic digits in some fields; read them before matching.
const digits = value => {
  if (typeof value !== 'string') return value
  const text = value.trim().replace(/[٠-٩۰-۹]/g, char => String(char.charCodeAt(0) - (char < '۰' ? 0x660 : 0x6f0)))
  return /^\d+$/.test(text) ? Number(text) : value
}
const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0

// The flat station ids are 18-digit JSON numbers and can be rounded. Trust them only for a station
// whose rounded double is unique in the official station list; otherwise require the nested string id
// or the station name. In particular, LUXOR's rounded value is shared by IDFU and ISNA.
const roundedStationId = value => /^\d+$/.test(String(value ?? '')) ? Number(String(value)) : null
const stationDoubleIsUnique = id => {
  const rounded = roundedStationId(id)
  return rounded !== null && ENR_STATIONS.filter(station => roundedStationId(station.id) === rounded).length === 1
}
const answerStationMatches = (station, flatId, expectedId, expectedName) => {
  if (station?.id != null) return String(station.id) === String(expectedId)
  if (station?.name) return String(station.name).trim().toUpperCase() === String(expectedName ?? '').trim().toUpperCase()
  return flatId != null && roundedStationId(flatId) === roundedStationId(expectedId) && stationDoubleIsUnique(expectedId)
}

// The official page for a route and date. It takes station NAMES; adding &trainNumber= breaks the page.
export function enrRouteLink({ from, to, date }) {
  const fromStation = enrStationId(from)
  const toStation = enrStationId(to)
  if (!fromStation || !toStation || fromStation.id === toStation.id || !validDate(date)) return ENR_SEATS_SOURCE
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

// The app writes some numbers with a class word attached («2030 تالجو») and sometimes in Arabic-Indic
// digits; the booking engine wants 1-5 Latin digits.
export function enrTrainNumber(value) {
  const match = String(value ?? '')
    .replace(/[٠-٩۰-۹]/g, char => String(char.charCodeAt(0) - (char < '۰' ? 0x660 : 0x6f0)))
    .match(/\d{1,5}/)
  return match ? match[0] : ''
}

// Pure: turn one /api/v1/tickets/search answer into the states the screen can show.
// expect = { fromId, toId, date } when the caller knows what it asked for; the answer must match it.
export function parseEnrSeats(routes, trainNumber, expect = null) {
  if (!Array.isArray(routes)) return { state: 'error', reason: 'not an array' }
  if (routes.length === 0) return { state: 'not_found' }
  const step = routes[0]?.steps?.[0]
  const coaches = step?.train?.servicePoints
  if (!Array.isArray(coaches)) return { state: 'error', reason: 'unexpected shape' }
  // Guard: never print a number for a train we did not ask about.
  if (String(step.train?.name ?? '').trim() !== String(trainNumber).trim()) return { state: 'error', reason: 'train mismatch' }
  // Guard: never print a number for a different journey than the one asked about.
  if (expect) {
    const fromMatches = answerStationMatches(step?.from, step?.fromId, expect.fromId, expect.fromEn)
    const toMatches = answerStationMatches(step?.to, step?.toId, expect.toId, expect.toEn)
    const date = String(step.fromDate ?? '').slice(0, 10)
    if (!fromMatches || !toMatches) return { state: 'error', reason: 'segment unverified' }
    if (expect.date && date !== expect.date) return { state: 'error', reason: 'date mismatch' }
  }

  const byClass = new Map()
  for (const coach of coaches) {
    const name = coach?.coachClass?.shortName
    if (!name) continue
    const seats = digits(coach?.params?.seatCount)
    if (!nonNegativeInteger(seats)) return { state: 'error', reason: 'bad seatCount' }
    const row = byClass.get(name) || { name, seats: 0, price: null }
    if (!Number.isSafeInteger(row.seats + seats)) return { state: 'error', reason: 'seat count overflow' }
    row.seats += seats
    if (row.price === null) {
      const raw = digits(routes[0]?.classesCostMap?.[coach.coachClass.id])
      row.price = nonNegativeInteger(raw) ? raw / 100 : null // classesCostMap is in piastres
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
  const link = enrRouteLink({ from, to, date })
  // A fare zone has no boarding point and no online quota: asking for its seats would return a
  // number that means something else. Say so, keep the official link, and never print a count.
  if (isEnrZoneOnly(from) || isEnrZoneOnly(to)) return { state: 'zone', readAt: new Date(), link }
  if (!fromStation || !toStation) return { state: 'unlinked', readAt: new Date(), link }
  // Do not ask a question we know is meaningless, and do not blame the railway for our bad input.
  if (fromStation.id === toStation.id || !validDate(date) || !/^\d{1,5}$/.test(String(trainNumber))) {
    return { state: 'error', reason: 'invalid search', readAt: new Date(), link }
  }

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
    if (!response.ok) return { state: 'error', reason: `HTTP ${response.status}`, readAt: new Date(), link }
    const parsed = parseEnrSeats(await response.json(), trainNumber, { fromId: fromStation.id, toId: toStation.id, fromEn: fromStation.en, toEn: toStation.en, date })
    return { ...parsed, readAt: new Date(), link }
  } catch (error) {
    return { state: 'error', reason: String(error?.name || error), readAt: new Date(), link }
  } finally {
    clearTimeout(timer)
  }
}
