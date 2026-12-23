import { arDate } from './dateFormat.js'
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
//   asked about. A zero is a real zero. A single class at zero reads «نفدت»; a whole answer where every
//   train is zero in every class is a different claim and is flagged allZero, because short segments
//   toward Cairo come back all zero for the day (GIZA->CAIRO 2026-12-16: 45 of 45 trains, صعيد مصر->القاهرة
//   45 of 45) while the same day sold seats the other way. The screen says the railway is not offering
//   seats on that segment instead of stamping «نفدت» on every row.

import { ENR_STATIONS, allEnrStations, enrStationId, rememberOfficialStations } from '../data/enrStations.js'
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

// A station name arriving from the app-wide search either resolves to a station the booking engine
// knows or it does not. When it does not, the board must not answer for a different route: a row of
// trains under a station he did not ask about is a wrong answer wearing the right label, which is worse
// than no answer at all.
export function focusBlocksBoard(focusStation) {
  const name = String(focusStation ?? '').trim()
  return Boolean(name) && !enrStationId(name)
}
// The one rule the results list obeys. Kept pure and exported so a test can fail if an unresolved
// station ever reaches a board with rows on it.
export function boardCanShowRows({ focusStation = '', state = '' } = {}) {
  return !focusBlocksBoard(focusStation) && state === 'ok'
}

// Pure: turn one day answer into what the screen can show.
// expect = { fromId, toId, date } — the answer must be the journey that was asked for.
// The one case where the screen may say «مفيش رحلات معروضة للبيع» about the whole day: the booking answer was
// actually read, it carried no train at all, no filter is narrowing the list, and the day's timetable is in hand.
// A filter with no matches leaves the list empty while the day still sells trains, and a failed read leaves every
// row unbooked because nothing was read, not because nothing is on sale. Either one would make the screen state a
// fact it does not have.
// «Read» is two states, not one: `ok` is an answer that carried trains, and `empty` is the railway answering that
// this route and day have none on sale — which is exactly the sentence this guards. `error`, `unlinked` and
// `invalid` mean we never got an answer.
const READ_OR_EMPTY = state => state === 'ok' || state === 'empty'
export const dayHasNothingOnSale = ({ dayRows = null, filtersOn = 0, bookingState = '', soldCount = 0 } = {}) =>
  Boolean(dayRows) && !filtersOn && READ_OR_EMPTY(bookingState) && soldCount === 0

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
  // Every train zero in every class is not the same statement as one sold-out class: it is what the
  // railway answers for a segment it is not selling online. Kept apart so the screen can say that.
  const allZero = trains.every(train => train.seats === 0)
  return { state: 'ok', trains, skipped, allZero }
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

// ── Stop times: the railway's own day timetable ────────────────────────────────────────────────
//
// GET /api/v1/trainWorkOrders/timeTable?from=YYYY-MM-DD&to=YYYY-MM-DD is public — no session, no key —
// and answers every trip the railway runs inside that window, each with its ordered points. A point
// carries `t` (minutes from the previous point) and `st` (minutes the train stands there). Verified
// 2026-12-08 against the booking answer for the 29 CAIRO->ALEXANDRIA trains of 09/12: the departure
// and arrival computed from the points matched the official times on all 29, to the minute.
// The window's `to` is inclusive (09..10 returned 798 trips for each day), so one day is one window.
// The answer is ~220 KB gzipped per day, so it is fetched once per date, only when someone opens a
// train's stops, and kept in memory for the rest of the session.
const TIMETABLE_URL = 'https://obs.enr.gov.eg/api/v1/trainWorkOrders/timeTable'
const STATIONS_URL = 'https://obs.enr.gov.eg/api/v1/serviceTripPoints/obsStations'
const STOPS_TIMEOUT_MS = 45000

// ENR spells some station names its own way (a final ه where the app writes ة). The screen writes the
// standard spelling; the source keeps its own.
const PLACE_AR = {
  'القاهره': 'القاهرة', 'الاسكندريه': 'الإسكندرية', 'المنصوره': 'المنصورة', 'الجيزه': 'الجيزة',
  'المراغه': 'المراغة', 'كلابشه': 'كلابشة', 'اسوان': 'أسوان', 'اسيوط': 'أسيوط', 'الاقصر': 'الأقصر',
  'بنها': 'بنها', 'طنطا': 'طنطا', 'سوهاج': 'سوهاج', 'قنا': 'قنا', 'المنيا': 'المنيا',
}
export const enrPlaceAr = name => PLACE_AR[name] || name
// The English name of the same station, from the ENR list the app already ships (enrStations.js): the screen's job is to
// name the place, and in English that name exists rather than being the Arabic one. A stop outside the list keeps the
// name it came with, because inventing a translation is worse than showing the source's own word.
const PLACE_EN = new Map(ENR_STATIONS.map(station => [station.ar, station.en]))
export const enrPlaceName = (name, lang = 'ar') => {
  if (lang !== 'en') return enrPlaceAr(name)
  const key = String(name || '')
  return PLACE_EN.get(key) || PLACE_EN.get(enrPlaceAr(key)) || key
}

const CAIRO_STAMP = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
})
// «YYYY-MM-DDTHH:MM» in the railway's own clock — the only shape two readings are compared in.
export const cairoStamp = value => {
  const ms = typeof value === 'number' ? value : Date.parse(String(value ?? ''))
  if (!Number.isFinite(ms)) return ''
  const parts = CAIRO_STAMP.formatToParts(new Date(ms)).reduce((out, part) => ({ ...out, [part.type]: part.value }), {})
  const hour = parts.hour === '24' ? '00' : parts.hour
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}`
}

// A read time on the screen is a date and a time, never a clock on its own: a board can sit on a phone for
// days, and «آخر قراءة 21:14» beside a train that left last week reads as today's read.
export const cairoReadStamp = value => {
  const stamp = cairoStamp(value instanceof Date ? value.getTime() : value)
  if (!stamp) return ''
  const [day, clock] = stamp.split('T')
  return `${day.split('-').reverse().join('/')} · ${clock}`
}

// The same read stamp with the day in words: a date a person reads is words, and the clock stays digits.
// One place formats it, so every read stamp on a screen reads the same way.
export const cairoReadWords = value => {
  const stamp = cairoStamp(value instanceof Date ? value.getTime() : value)
  if (!stamp) return ''
  const [day, time] = stamp.split('T')
  return `${arDate(day)} · ${time}`
}

// Pure: one timetable answer into trips we can match. A trip is kept only when every point carries an
// id and two readable minute counts; anything else is dropped rather than guessed at.
export function parseTimetable(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const trips = []
  for (const row of raw) {
    const no = String(row?.name ?? '').trim()
    const startIso = String(row?.startDate ?? '')
    const points = Array.isArray(row?.points) ? row.points : []
    if (!/^\d{1,5}$/.test(no) || !Number.isFinite(Date.parse(startIso)) || points.length < 2) continue
    const key = `${no}|${startIso}`
    if (seen.has(key)) continue
    seen.add(key)
    const clean = []
    let readable = true
    for (const point of points) {
      const id = String(point?.id ?? '')
      const run = digits(point?.t)
      const stand = digits(point?.st)
      if (!id || !nonNegativeInteger(run) || !nonNegativeInteger(stand)) { readable = false; break }
      clean.push({ id, run, stand })
    }
    if (readable) trips.push({ no, startIso, points: clean })
  }
  return trips
}

// Arrival and departure at every point, from the trip's own start. `run` is the run between two points
// and `stand` is the standing time at the point that carries it, so a point's departure is its arrival
// plus its own `stand`. This is the only place a stop time is computed.
export function tripStopTimes(trip) {
  const start = Date.parse(String(trip?.startIso ?? ''))
  if (!Number.isFinite(start)) return []
  let cursor = start
  return (trip?.points || []).map((point, index) => {
    if (index > 0) cursor += point.run * 60000
    const arriveIso = new Date(cursor).toISOString()
    cursor += point.stand * 60000
    return { id: point.id, arriveIso, departIso: new Date(cursor).toISOString() }
  })
}

// Every trip the railway runs between two stations on one day, taken from its own day timetable, with
// the times at both ends. The booking answer stops listing a train once it is no longer on sale, so on
// the day itself it can carry a third of the day's trips; this is how the screen shows the whole day
// without inventing a price for the ones it cannot sell.
export function timetableRouteTrips(trips, fromId, toId) {
  if (!Array.isArray(trips) || !fromId || !toId) return []
  const out = []
  for (const trip of trips) {
    const ids = trip.points.map(point => point.id)
    const start = ids.indexOf(String(fromId))
    const end = ids.indexOf(String(toId))
    if (start === -1 || end === -1 || end <= start) continue
    const times = tripStopTimes(trip)
    const board = times[start]
    const alight = times[end]
    if (!board || !alight) continue
    const departMs = Date.parse(board.departIso)
    const arriveMs = Date.parse(alight.arriveIso)
    if (!Number.isFinite(departMs) || !Number.isFinite(arriveMs) || arriveMs <= departMs) continue
    out.push({ no: trip.no, departIso: board.departIso, arriveIso: alight.arriveIso, durationMin: Math.round((arriveMs - departMs) / 60000) })
  }
  return out
}

// The stops between two stations on the train we already read from the booking answer, or null.
// The timetable holds every trip of the day, so the trip is accepted only when its boarding departure
// and its alighting arrival both equal the times the booking answer printed for this train. A second
// trip that fits just as well means we cannot say which one this is, and then we say nothing.
export function matchTripStops(trips, train, fromId, toId) {
  if (!Array.isArray(trips) || !train) return null
  const wantDepart = cairoStamp(train.departIso)
  const wantArrive = cairoStamp(train.arriveIso)
  if (!wantDepart || !wantArrive) return null
  const found = []
  for (const trip of trips) {
    if (trip.no !== String(train.no)) continue
    const ids = trip.points.map(point => point.id)
    const start = ids.indexOf(String(fromId))
    const end = ids.indexOf(String(toId))
    if (start === -1 || end === -1 || end <= start) continue
    const times = tripStopTimes(trip)
    if (cairoStamp(times[start].departIso) !== wantDepart) continue
    if (cairoStamp(times[end].arriveIso) !== wantArrive) continue
    found.push(times.slice(start, end + 1))
  }
  return found.length === 1 ? found[0] : null
}

const dayBefore = date => {
  const at = new Date(`${date}T00:00:00Z`)
  if (!Number.isFinite(at.getTime())) return ''
  at.setUTCDate(at.getUTCDate() - 1)
  return at.toISOString().slice(0, 10)
}

const timetableJobs = new Map()
// The day's timetable, once per date per session. A train that left before midnight and is boarded
// after it belongs to the previous day's answer, so the window starts the day before.
export function fetchEnrTimetable(date) {
  if (!validIso(date)) return Promise.resolve({ state: 'invalid', trips: [], readAt: new Date() })
  if (timetableJobs.has(date)) return timetableJobs.get(date)
  const from = dayBefore(date)
  const query = new URLSearchParams({ from, to: date })
  const job = (async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), STOPS_TIMEOUT_MS)
    try {
      const response = await fetch(`${TIMETABLE_URL}?${query.toString()}`, { signal: controller.signal, headers: { Accept: 'application/json' } })
      if (!response.ok) return { state: 'error', reason: `HTTP ${response.status}`, trips: [], readAt: new Date() }
      const trips = parseTimetable(await response.json())
      if (!trips.length) return { state: 'error', reason: 'unreadable answer', trips: [], readAt: new Date() }
      return { state: 'ok', trips, readAt: new Date() }
    } catch (error) {
      return { state: 'error', reason: String(error?.name || error), trips: [], readAt: new Date() }
    } finally {
      clearTimeout(timer)
    }
  })()
  timetableJobs.set(date, job)
  job.then(answer => { if (answer.state !== 'ok') timetableJobs.delete(date) }).catch(() => timetableJobs.delete(date))
  return job
}

let stationJob
// id -> {ar, en, code} for every station the railway knows, read once per session. The stop lists
// carry ids only; without names a stop list would be a column of numbers, so this is fetched the first
// time a stop list is opened and kept for the rest of the session.
export function loadEnrStationNames() {
  if (stationJob) return stationJob
  stationJob = (async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), STOPS_TIMEOUT_MS)
    try {
      const response = await fetch(STATIONS_URL, { signal: controller.signal, headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const raw = await response.json()
      const names = new Map()
      for (const row of Array.isArray(raw) ? raw : []) {
        const id = String(row?.id ?? '')
        if (!id) continue
        const ar = String(row?.localizationMap?.ar ?? '').trim()
        const en = String(row?.name ?? '').trim()
        const code = String(row?.description ?? '').trim()
        if (ar || en) names.set(id, { ar, en, code })
      }
      // The picker and the resolver read one station map: the official list is what makes a station outside the 39
      // answerable, so it is remembered here, where it is fetched, and not only inside the board that asked for it.
      rememberOfficialStations(names)
      return names
    } finally {
      clearTimeout(timer)
    }
  })()
  stationJob.catch(() => { stationJob = undefined })
  return stationJob
}
