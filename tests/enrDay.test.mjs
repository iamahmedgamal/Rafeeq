import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { enrClassAr, enrSeatsLabel, parseEnrDay } from '../src/utils/enrDay.js'
import { ENR_STATIONS } from '../src/data/enrStations.js'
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
