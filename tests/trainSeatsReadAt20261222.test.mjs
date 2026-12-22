import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seatsLine } from '../src/utils/liveBusTrips.js'
import { trEn } from '../src/utils/i18nContent.js'

// Ahmed, 22 Dec 2026: a seat count without the moment it was read is a claim nobody can check, and a count that
// came from a file while the operator's own page said otherwise costs the app its credibility. The train board reads
// the railway's booking engine on every search (enrDay.fetchEnrDay, no cache), so the number is live - and the card
// now prints the read time beside it instead of leaving the person to guess.
const board = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')

test('the train card prints the read time of the live seat answer', () => {
  assert.match(board, /const dayReadAt = result\?\.readAt \? new Date\(result\.readAt\)\.toLocaleTimeString/)
  assert.match(board, /data-testid="enr-day-readat"/)
  assert.match(board, /من محرك حجز السكة الحديد، مش رقم محفوظ/)
  // The line sits inside the card, under the class rows that carry the numbers.
  const readAtAt = board.indexOf('enr-day-readat')
  const rowsAt = board.indexOf('{shown.map(row => (')
  assert.ok(rowsAt > 0 && readAtAt > rowsAt, 'the read time must follow the class rows it describes')
})

test('the day board reads the railway live and never the stored seat field', () => {
  assert.match(board, /fetchEnrDay\(\{ from: fromNameValue, to: toNameValue, date \}\)/)
  assert.ok(!board.includes('seatsAvailable'), 'a stored seat count must not reach the board')
})

test('a count with no published total never reads as "out of how many"', () => {
  // High Jet publishes available_seats and no total (server/_liveBus.js: seatsTotal: null), so the line must not
  // invent a denominator for it.
  assert.equal(seatsLine(12, null), 'فاضل 12 مقعد')
  assert.ok(!seatsLine(12, null).includes('من'))
  assert.equal(seatsLine(12, 40), 'فاضل 12 مقعد من 40')
  assert.equal(seatsLine(0, 40), 'نفدت المقاعد')
  assert.equal(seatsLine(null, 40), 'التوافر مش متأكد')
})

test('the read-time line has an English entry, not Arabic on an English screen', () => {
  assert.equal(trEn('من محرك حجز السكة الحديد، مش رقم محفوظ', 'en'), "from the railway's booking engine, not a stored number")
  assert.equal(trEn('آخر قراءة', 'en'), 'Last read')
})
