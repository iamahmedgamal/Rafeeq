import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seatsLine } from '../src/utils/liveBusTrips.js'

// Ahmed, 22 Dec 2026, twice: first «المقاعد لازم تبقى في نفس الثانية اللي بيسيرش بها اليوزر», then, when the answer
// offered a read-time label instead, «مفيش حاجة اسمها تحط رقم القراءة وتستسهل … عايز كل حاجة تظهر لايف وقت البحث».
// So there is no compromise to test here: a seat number is printed only when it came from the operator's own answer
// for this search, and a screen with no live read prints no number and offers the operator's booking page.
const board = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')

test('the day board reads the railway on every search and never a stored seat field', () => {
  assert.match(board, /fetchEnrDay\(\{ from: fromNameValue, to: toNameValue, date \}\)/)
  assert.ok(!board.includes('seatsAvailable'), 'a stored seat count must not reach the board')
  // The numbers on the cards come from `result`, the live answer, not from the timetable rows that carry no seats.
  assert.match(board, /const rows = useMemo\(\(\) => \{\n    if \(result\?\.state !== 'ok'\) return \[\]/)
})

test('no screen prints a read-time label in place of a live number', () => {
  assert.ok(!board.includes('enr-day-readat'), 'the read-time label was cancelled by Ahmed on 22 Dec')
})

test('a count with no published total never reads as "out of how many"', () => {
  assert.equal(seatsLine(12, null), 'فاضل 12 مقعد')
  assert.ok(!seatsLine(12, null).includes('من'))
  assert.equal(seatsLine(12, 40), 'فاضل 12 مقعد من 40')
  assert.equal(seatsLine(0, 40), 'نفدت المقاعد')
  assert.equal(seatsLine(null, 40), 'التوافر مش متأكد')
})
