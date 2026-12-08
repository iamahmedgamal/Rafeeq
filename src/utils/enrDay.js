// Every train that runs one route on one day, read from the railway's own booking engine
// (obs.enr.gov.eg) at the moment the person asks. No cache, no polling, no background sweep.
//
// WHAT THIS MODULE WILL AND WILL NOT SAY
// - One request answers the whole day: no train number is sent, so the railway lists every train it
//   sells between the two stations on that date. Verified 2026-12-08: CAIRO->ALEXANDRIA 09/12 came
//   back with 29 trains, CAIRO->ASWAN 21, EL-GIZA->ALEXANDRIA 7.
// - A train is printed only when its answer reconciles with itself: one step, the two stations we
//   asked about, the date we asked about, a train number, and its coaches' seat counts adding up to
//   the total the railway itself prints for that train. Checked on 162 trains over six route-days: the
//   sum matched every time. A train that does not reconcile is dropped and counted, never guessed at.
// - An empty answer is NOT "no trains" and NOT "sold out". The railway answers with an empty list for a
//   date it is not selling yet (2026-12-22 returned 36 trains, 2026-12-29 returned none) and for today
//   once the last departure has gone. The screen says that in words.
// - Fares are the fare the railway charges that class on that segment, printed per class. There is no
//   "starting from" number: a class whose fare cannot be read says «السعر على الموقع».
// - Seats are per class and per segment, counted the way the railway counts them for the two stations
//   asked about. A zero is a real zero and reads «نفدت».

import { ENR_STATIONS, enrStationId } from '../data/enrStations.js'
import { enrRouteLink } from './enrSeats.js'
import { dmyToIso, isoToDmy } from './dateFormat.js'

const SEARCH_URL = 'https://obs.enr.gov.eg/api/v1/tickets/search'
// The railway takes its time on a full day: 6-15s observed on six route-days. A timeout shorter than
// this would turn a slow but correct answer into «مش متأكد».
const TIMEOUT_MS = 45000

// The railway's own class codes, in the order a passenger reads them, with the words the app uses
// everywhere else for the same class.
export const ENR_CLASS_ORDER = ['PRIMUM VIP', 'AC 1', 'AC 2', 'AC 3', 'GA 2']
export const ENR_CLASS_AR = {
  'PRIMUM VIP': 'بريميوم VIP',
  'AC 1': 'تكييف درجة أولى',
  'AC 2': 'تكييف درجة تانية',
  'AC 3': 'تكييف درجة تالتة',
  'GA 2': 'درجة تانية عادية',
}
export const enrClassAr = name => ENR_CLASS_AR[name] || name
const classRank = name => {
  const at = ENR_CLASS_ORDER.indexOf(name)
  return at === -1 ? ENR_CLASS_ORDER.length : at
}

// A date the app can ask about: it must survive the dd/mm/yyyy round trip the date field uses.
const validIso = value => Boolean(value && dmyToIso(isoToDmy(value)) === value)
// The portal prints Arabic-Indic digits in some fields; read them before matching.
const digits = value => {
  if (typeof value !== 'string') return value
  const text = value.trim().replace(/[٠-٩۰-۹]/g, char => String(char.charCodeAt(0) - (char < '۰' ? 0x660 : 0x6f0)))
  return /^\d+$/.test(text) ? Number(text) : value
}
const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0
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

// Arabic counts a seat differently at 1, 2, 3-10, 11-99 and 100+. A bare number reads like a machine.
export function enrSeatsLabel(seats) {
  if (!nonNegativeInteger(seats)) return ''
  if (seats === 0) return 'مفيش مقاعد'
  if (seats === 1) return 'مقعد واحد'
  if (seats === 2) return 'مقعدان'
  const mod = seats % 100
  if (mod >= 3 && mod <= 10) return `${seats} مقاعد`
  if (mod >= 11 && mod <= 99) return `${seats} مقعدًا`
  return `${seats} مقعد`
}

// One route out of the day answer, or null when it cannot be printed as it stands.
function readTrain(route, expect) {
  const steps = route?.steps
  if (!Array.isArray(steps) || steps.length !== 1) return null
  const step = steps[0]
  // The flat ids can be rounded and may collide between stations, so they prove a route only when
  // the expected station's rounded value is unique; prefer the exact nested id or station name.
  if (!answerStationMatches(step?.from, step?.fromId, expect.fromId, expect.fromEn)) return null
  if (!answerStationMatches(step?.to, step?.toId, expect.toId, expect.toEn)) return null
  const day = String(step?.fromDate ?? '').slice(0, 10)
  if (day !== expect.date) return null
  const no = String(step?.train?.name ?? '').trim()
  if (!/^\d{1,5}$/.test(no)) return null
  const coaches = step?.train?.servicePoints
  if (!Array.isArray(coaches) || coaches.length === 0) return null

  const byClass = new Map()
  let sum = 0
  for (const coach of coaches) {
    const name = coach?.coachClass?.shortName
    if (!name) return null
    const seats = digits(coach?.params?.seatCount)
    if (!nonNegativeInteger(seats)) return null
    sum += seats
    if (!Number.isSafeInteger(sum)) return null
    const row = byClass.get(name) || { name, seats: 0, fare: null }
    row.seats += seats
    if (row.fare === null) {
      const raw = digits(route?.classesCostMap?.[coach.coachClass.id] ?? coach?.cost)
      if (nonNegativeInteger(raw)) row.fare = raw / 100 // the answer carries piastres
    }
    byClass.set(name, row)
  }

  // The railway prints its own total for the train. If our classes do not add up to it, one of the two
  // is wrong and neither can be printed.
  const printed = digits(step?.availableSeats)
  if (nonNegativeInteger(printed) && printed !== sum) return null

  const departMs = Date.parse(String(step?.fromDate ?? ''))
  const arriveMs = Date.parse(String(step?.finishDate ?? ''))
  if (!Number.isFinite(departMs) || !Number.isFinite(arriveMs) || arriveMs <= departMs) return null
  const duration = digits(step?.duration)
  const durationMin = nonNegativeInteger(duration) ? duration : Math.round((arriveMs - departMs) / 60000)

  const classes = [...byClass.values()].sort((a, b) => classRank(a.name) - classRank(b.name) || a.name.localeCompare(b.name))
  return {
    no,
    departIso: String(step.fromDate),
    arriveIso: String(step.finishDate),
    durationMin,
    seats: sum,
    classes,
  }
}

// Pure: turn one day answer into what the screen can show.
// expect = { fromId, toId, date } — the answer must be the journey that was asked for.
export function parseEnrDay(routes, expect = {}) {
  if (!Array.isArray(routes)) return { state: 'error', reason: 'not an array' }
  if (routes.length === 0) return { state: 'empty' }
  const trains = []
  let skipped = 0
  for (const route of routes) {
    const train = readTrain(route, expect)
    if (train) trains.push(train)
    else skipped += 1
  }
  trains.sort((a, b) => Date.parse(a.departIso) - Date.parse(b.departIso) || a.no.localeCompare(b.no))
  if (!trains.length) return { state: 'error', reason: 'unreadable answer', skipped }
  return { state: 'ok', trains, skipped }
}

// One route, one day, one request. No cache, no retry loop, no background sweep.
export async function fetchEnrDay({ from, to, date }) {
  const fromStation = enrStationId(from)
  const toStation = enrStationId(to)
  const link = enrRouteLink({ from, to, date })
  if (!fromStation || !toStation) return { state: 'unlinked', readAt: new Date(), link }
  // Do not ask a question we know is meaningless, and do not blame the railway for our bad input.
  if (fromStation.id === toStation.id || !validIso(date)) return { state: 'invalid', readAt: new Date(), link }

  const query = new URLSearchParams({
    from: fromStation.id,
    to: toStation.id,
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
    const parsed = parseEnrDay(await response.json(), { fromId: fromStation.id, toId: toStation.id, fromEn: fromStation.en, toEn: toStation.en, date })
    return { ...parsed, readAt: new Date(), link }
  } catch (error) {
    return { state: 'error', reason: String(error?.name || error), readAt: new Date(), link }
  } finally {
    clearTimeout(timer)
  }
}
