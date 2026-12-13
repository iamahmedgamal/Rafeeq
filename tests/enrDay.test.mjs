import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { boardCanShowRows, cairoReadStamp, cairoStamp, enrClassAr, enrSeatsLabel, focusBlocksBoard, matchTripStops, parseEnrDay, parseTimetable, tripStopTimes } from '../src/utils/enrDay.js'
import { ENR_STATIONS, enrStationId } from '../src/data/enrStations.js'
import { parseEnrSeats } from '../src/utils/enrSeats.js'

// Shapes below are trimmed from a real answer of the railway's own search
// (obs.enr.gov.eg/api/v1/tickets/search, CAIRO->ALEXANDRIA 2026-12-09). Only the long per-seat id
// arrays are left out; every field the module reads is kept exactly as the railway sent it.
const CAIRO = '606534187276566625'
const ALEX = '606535384603557938'
const ASWAN = '606535392467877956'
const coach = (shortName, id, seatCount, cost) => ({ params: { seatCount: String(seatCount) }, coachClass: { id, shortName }, cost })
const route = ({
  no = '2025',
  fromId = CAIRO,
  toId = ALEX,
  from = '2026-12-09T08:00:00.000+02:00',
  finish = '2026-12-09T10:30:00.000+02:00',
  duration = 150,
  availableSeats,
  classesCostMap = {},
  coaches = [],
} = {}) => ({
  steps: [{ fromId, toId, fromDate: from, finishDate: finish, duration, availableSeats, train: { name: no, servicePoints: coaches } }],
  classesCostMap,
})
const expect = { fromId: CAIRO, toId: ALEX, date: '2026-12-09' }

test('one day answer becomes the trains of that day, earliest first', () => {
  const answer = [
    route({ no: '2025', availableSeats: 9, coaches: [coach('AC 2', '1210001', 6, 30000), coach('AC 1', '1210000', 3, 50000)], classesCostMap: { 1210000: 50000, 1210001: 30000 } }),
    route({ no: '901', from: '2026-12-09T06:10:00.000+02:00', finish: '2026-12-09T09:15:00.000+02:00', availableSeats: 0, coaches: [coach('AC 2', '1210001', 0, 30000)], classesCostMap: { 1210001: 30000 } }),
  ]
  const day = parseEnrDay(answer, expect)
  assert.equal(day.state, 'ok')
  assert.equal(day.skipped, 0)
  assert.deepEqual(day.trains.map(train => train.no), ['901', '2025'])
  const early = day.trains[0]
  assert.equal(early.seats, 0)
  assert.deepEqual(early.classes, [{ name: 'AC 2', seats: 0, fare: 300 }])
  const later = day.trains[1]
  assert.equal(later.seats, 9)
  assert.equal(later.durationMin, 150)
  // AC 1 comes before AC 2 in the reading order, whatever order the coaches arrived in.
  assert.deepEqual(later.classes, [{ name: 'AC 1', seats: 3, fare: 500 }, { name: 'AC 2', seats: 6, fare: 300 }])
})

test('an empty day is empty, not an error and not sold out', () => {
  assert.deepEqual(parseEnrDay([], expect), { state: 'empty' })
  const source = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')
  assert.match(source, /جرّب يوم قريب من «يوم السفر» فوق/)
})

test('a day where every train answers zero is flagged, so it never reads as 45 sold-out trains', () => {
  // The shape GIZA->CAIRO and صعيد مصر->القاهرة came back with on 2026-12-16: every trip one coach, zero seats.
  const answer = [
    route({ no: '1007', availableSeats: 0, coaches: [coach('GA 2', '1210059', 0, 1500)], classesCostMap: { 1210059: 1500 } }),
    route({ no: '2013', from: '2026-12-09T06:10:00.000+02:00', finish: '2026-12-09T09:15:00.000+02:00', availableSeats: 0, coaches: [coach('AC 3', '1210061', 0, 5000)], classesCostMap: { 1210061: 5000 } }),
  ]
  const day = parseEnrDay(answer, expect)
  assert.equal(day.state, 'ok')
  assert.equal(day.allZero, true)
  // One zero class beside a class that still sells is the railway's own zero, and it stays «نفدت».
  const mixed = parseEnrDay([
    route({ no: '2025', availableSeats: 9, coaches: [coach('AC 2', '1210001', 9, 30000), coach('AC 1', '1210000', 0, 50000)], classesCostMap: { 1210000: 50000, 1210001: 30000 } }),
  ], expect)
  assert.equal(mixed.allZero, false)
  const source = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')
  assert.match(source, /allZero \? trEn\('مفيش مقاعد معروضة', lang\) : trEn\('نفدت', lang\)/)
  assert.match(source, /data-testid="enr-day-all-zero"/)
})

test('a train for another journey is dropped, never printed', () => {
  const answer = [
    route({ no: '2025', toId: ASWAN, availableSeats: 5, coaches: [coach('AC 2', '1210001', 5, 30000)] }),
    route({ no: '901', from: '2026-12-10T08:10:00.000+02:00', finish: '2026-12-10T11:15:00.000+02:00', availableSeats: 5, coaches: [coach('AC 2', '1210001', 5, 30000)] }),
  ]
  const day = parseEnrDay(answer, expect)
  assert.equal(day.state, 'error')
  assert.equal(day.reason, 'unreadable answer')
  assert.equal(day.skipped, 2)
})

test('a train whose classes do not add up to the railway total is dropped', () => {
  const answer = [route({ no: '2025', availableSeats: 297, coaches: [coach('AC 1', '1210000', 4, 50000), coach('AC 2', '1210001', 7, 30000)] })]
  assert.equal(parseEnrDay(answer, expect).state, 'error')
})

test('a coach with no readable seat count drops its train and keeps the others', () => {
  const broken = route({ no: '2025', availableSeats: 5, coaches: [{ params: {}, coachClass: { id: '1210001', shortName: 'AC 2' } }] })
  const good = route({ no: '901', from: '2026-12-09T09:00:00.000+02:00', finish: '2026-12-09T11:30:00.000+02:00', availableSeats: 5, coaches: [coach('AC 2', '1210001', 5, 30000)] })
  const day = parseEnrDay([broken, good], expect)
  assert.equal(day.state, 'ok')
  assert.equal(day.skipped, 1)
  assert.deepEqual(day.trains.map(train => train.no), ['901'])
})

test('a train with no number is dropped', () => {
  const answer = [route({ no: '', availableSeats: 1, coaches: [coach('AC 2', '1210001', 1, 30000)] })]
  assert.equal(parseEnrDay(answer, expect).state, 'error')
})

test('Arabic-Indic digits in the answer are read as numbers', () => {
  const answer = [route({ no: '2025', availableSeats: '٣', coaches: [coach('AC 2', '1210001', '٣', 30000)], classesCostMap: { 1210001: '٣٠٠٠٠' } })]
  const day = parseEnrDay(answer, expect)
  assert.equal(day.state, 'ok')
  assert.deepEqual(day.trains[0].classes, [{ name: 'AC 2', seats: 3, fare: 300 }])
})

test('a class with no readable fare says nothing about the fare instead of zero', () => {
  const answer = [route({ no: '2025', availableSeats: 2, coaches: [coach('PRIMUM VIP', '999', 2, undefined)] })]
  const day = parseEnrDay(answer, expect)
  assert.equal(day.state, 'ok')
  assert.equal(day.trains[0].classes[0].fare, null)
})

test('an answer that is not a list is an error, not an empty day', () => {
  assert.equal(parseEnrDay({ routes: [] }, expect).state, 'error')
  assert.equal(parseEnrDay(null, expect).state, 'error')
})

test('seat counts read like Arabic, not like a number in a box', () => {
  assert.equal(enrSeatsLabel(0), 'مفيش مقاعد')
  assert.equal(enrSeatsLabel(1), 'مقعد واحد')
  assert.equal(enrSeatsLabel(2), 'مقعدان')
  assert.equal(enrSeatsLabel(3), '3 مقاعد')
  assert.equal(enrSeatsLabel(11), '11 مقعدًا')
  assert.equal(enrSeatsLabel(100), '100 مقعد')
  assert.equal(enrSeatsLabel(297), '297 مقعدًا')
  assert.equal(enrSeatsLabel(-1), '')
})

test('the railway class codes get the app words', () => {
  assert.equal(enrClassAr('AC 1'), 'تكييف درجة أولى')
  assert.equal(enrClassAr('PRIMUM VIP'), 'بريميوم VIP')
  assert.equal(enrClassAr('SOMETHING NEW'), 'SOMETHING NEW')
})

test('the answer repeats the station ids as numbers that JavaScript rounds; the guard reads the string id', () => {
  // 606534187276566625 cannot survive JSON.parse as a number: it arrives as 606534187276566700. Reading
  // the numeric copy first made every real seat check answer «التوافر مش متأكد» (segment mismatch).
  const answer = route({ no: '2025', availableSeats: 1, coaches: [coach('AC 2', '1210001', 1, 30000)], classesCostMap: { 1210001: 30000 } })
  answer.steps[0].fromId = 606534187276566700
  answer.steps[0].toId = 606535384603557900
  answer.steps[0].from = { id: CAIRO }
  answer.steps[0].to = { id: ALEX }
  assert.equal(parseEnrDay([answer], expect).state, 'ok')
  assert.equal(parseEnrSeats([answer], '2025', expect).state, 'ok')
})


test('day-board rejects rounded station numbers when their double collides', () => {
  const luxor = '606535391914229829'
  const luxorDouble = JSON.parse(luxor)
  const answer = [route({ no: '903', toId: luxorDouble, availableSeats: 4, coaches: [coach('AC 2', '1210001', 4, 30000)] })]
  assert.equal(parseEnrDay(answer, { ...expect, toId: luxor, toEn: 'LUXOR' }).state, 'error', 'LUXOR shares this rounded value with IDFU and ISNA')
  const cairo = ENR_STATIONS.find(station => station.en === 'CAIRO').id
  const alex = ENR_STATIONS.find(station => station.en === 'ALEXANDRIA').id
  const unique = [route({ no: '903', fromId: JSON.parse(cairo), toId: JSON.parse(alex), availableSeats: 4, coaches: [coach('AC 2', '1210001', 4, 30000)] })]
  assert.equal(parseEnrDay(unique, { ...expect, fromEn: 'CAIRO', toEn: 'ALEXANDRIA' }).state, 'ok', 'unique station doubles remain a safe fallback')
})

// ── Stop times ───────────────────────────────────────────────────────────────────────────────────
// Trimmed from the railway's own day timetable
// (obs.enr.gov.eg/api/v1/trainWorkOrders/timeTable, from=2026-12-08&to=2026-12-09). Train 2025 leaves
// CAIRO at 08:00, stands 9 minutes in SIDI GABER and reaches ALEXANDRIA at 10:30 — the same two times
// the booking answer prints for it, which is what the matcher checks against.
const SIDI_GABER = '606535383991189602'
const TRIP_2025 = { name: '2025', startDate: '2026-12-09T08:00:00.000+02:00', points: [
  { id: CAIRO, dist: 0, t: 0, st: 0 },
  { id: SIDI_GABER, dist: 203065, t: 134, st: 9 },
  { id: ALEX, dist: 4826, t: 7, st: 0 },
] }
const booked = (no, depart, arrive) => ({ no, departIso: depart, arriveIso: arrive })
const BOOKED_2025 = booked('2025', '2026-12-09T08:00:00.000+02:00', '2026-12-09T10:30:00.000+02:00')

test('a timetable answer becomes trips, and a point without readable minutes drops the trip', () => {
  const good = parseTimetable([TRIP_2025])
  assert.equal(good.length, 1)
  assert.deepEqual(good[0].points[1], { id: SIDI_GABER, run: 134, stand: 9 })
  // The same work order is listed twice in a real answer.
  assert.equal(parseTimetable([TRIP_2025, TRIP_2025]).length, 1)
  const broken = { ...TRIP_2025, points: [...TRIP_2025.points.slice(0, 2), { id: ALEX, t: 'x', st: 0 }] }
  assert.equal(parseTimetable([broken]).length, 0)
  assert.equal(parseTimetable('not an array').length, 0)
})

test('a stop gets its arrival from the run and its departure from its own standing time', () => {
  const times = tripStopTimes(parseTimetable([TRIP_2025])[0])
  assert.equal(times.length, 3)
  assert.equal(cairoStamp(times[0].departIso), '2026-12-09T08:00')
  assert.equal(cairoStamp(times[1].arriveIso), '2026-12-09T10:14')
  assert.equal(cairoStamp(times[1].departIso), '2026-12-09T10:23')
  assert.equal(cairoStamp(times[2].arriveIso), '2026-12-09T10:30')
})

test('the stops are printed only for the trip whose times match the booking answer', () => {
  const trips = parseTimetable([TRIP_2025])
  const stops = matchTripStops(trips, BOOKED_2025, CAIRO, ALEX)
  assert.equal(stops.length, 3)
  assert.deepEqual(stops.map(stop => stop.id), [CAIRO, SIDI_GABER, ALEX])
  // A different arrival time is a different trip, and nothing is printed for it.
  assert.equal(matchTripStops(trips, booked('2025', '2026-12-09T08:00:00.000+02:00', '2026-12-09T10:35:00.000+02:00'), CAIRO, ALEX), null)
  // The window holds two days; the same train number on the next day must not answer for this one.
  const nextDay = { ...TRIP_2025, startDate: '2026-12-10T08:00:00.000+02:00' }
  assert.equal(matchTripStops(parseTimetable([nextDay]), BOOKED_2025, CAIRO, ALEX), null)
  // Two trips that both fit mean we cannot say which one this is.
  assert.equal(matchTripStops(parseTimetable([TRIP_2025, TRIP_2025]), BOOKED_2025, CAIRO, ALEX).length, 3)
  // Asking for a station the trip never calls at is not a stop list.
  assert.equal(matchTripStops(trips, BOOKED_2025, CAIRO, ASWAN), null)
})

test('a station the booking engine does not know never leaves rows on the board', () => {
  // The app-wide search can send any name. When it is not one of the booking stations, the board must
  // say so and keep the route it had — a list of another route's trains under his station is a wrong
  // answer wearing the right label.
  assert.equal(focusBlocksBoard('محطة مش موجودة خالص'), true)
  assert.equal(focusBlocksBoard('محطة وهمية'), true)
  assert.equal(focusBlocksBoard('القاهره'), false)
  assert.equal(focusBlocksBoard('CAIRO'), false)
  assert.equal(focusBlocksBoard(''), false)
  // And the results list obeys it, whatever the answer says.
  assert.equal(boardCanShowRows({ focusStation: 'محطة وهمية', state: 'ok' }), false)
  assert.equal(boardCanShowRows({ focusStation: 'محطة وهمية', state: 'empty' }), false)
  assert.equal(boardCanShowRows({ focusStation: 'القاهره', state: 'ok' }), true)
  assert.equal(boardCanShowRows({ focusStation: 'القاهره', state: 'error' }), false)
  assert.equal(boardCanShowRows({ state: 'ok' }), true)
})

test('a station name is matched on whole words, so another place cannot answer for it', () => {
  // «شبين القناطر» is a real railway station that is not one of the 38 the booking engine knows, and
  // «القناطر» carries «قنا» inside it: a substring match handed Qena's trains to a Shibin El-Qanater search.
  assert.equal(enrStationId('شبين القناطر'), null)
  assert.equal(enrStationId('القناطر الخيريه'), null)
  assert.equal(enrStationId('القاهره رمسيس')?.en, 'CAIRO')
  assert.equal(enrStationId('الاسكندريه سيدى جابر')?.en, 'ALEXANDRIA')
  assert.equal(enrStationId('محطة قطار المنصورة')?.en, 'EL-MNSOURA')
  assert.equal(enrStationId('EL-GIZA')?.en, 'EL-GIZA')
  assert.equal(enrStationId('EL GIZA')?.en, 'EL-GIZA')
  assert.equal(focusBlocksBoard('شبين القناطر'), true, 'the board is told it cannot ask instead of being handed another line')
  assert.equal(focusBlocksBoard('القاهره'), false)
})

test('a read time carries its date, not a clock on its own', () => {
  assert.equal(cairoReadStamp('2026-12-09T21:14:00+02:00'), '09/12/2026 · 21:14')
  assert.equal(cairoReadStamp(new Date('2026-12-09T19:05:00Z')), '09/12/2026 · 21:05')
  assert.equal(cairoReadStamp(''), '')
})
