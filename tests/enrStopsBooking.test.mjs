import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const board = readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')
const transit = readFileSync(new URL('../src/data/transit.js', import.meta.url), 'utf8')

// The stops sheet asks the railway's own day timetable for a train's stops. When that answer does not come back, the
// person is left holding a message and nothing to do about it, so the sheet has to leave them at the official booking
// page for this route and day.
test('a stop list that cannot be read still leaves the official booking page', () => {
  const found = board.slice(board.indexOf('const stopsBody =')).match(/const stopsBody =[\s\S]*?\n  \}/)
  assert.ok(found, 'the stops body moved; update this test')
  const body = found[0]
  assert.ok(body.includes("entry.state === 'error' || entry.state === 'nomatch'"), 'both dead ends share one branch')
  assert.ok(body.includes('data-testid="enr-stops-booking"'), 'the booking link is in the stops sheet')
  assert.ok(body.includes("'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'") || body.includes('BOOKING_URL'),
    'the link points at the official ENR booking page')
  assert.match(board, /const BOOKING_URL = 'https:\/\/obs\.enr\.gov\.eg\/o-city\/obs\/enr\/railway\/en\/booktickets'/,
    'the official booking address is the one the rest of the tab uses')
  assert.ok(body.indexOf('الجدول الرسمي مارجّعش') < body.indexOf('enr-stops-booking'), 'the link follows the message')
})

// «PRIMUM VIP» is the railway's own class name in its API, and the filter matches on it. The chip a person reads says
// it in Arabic like every other class, and the id keeps the railway's spelling so the filter still finds the rows.
test('the primum class reads in Arabic on the chip and keeps the railway spelling as its id', () => {
  assert.ok(transit.includes("{id:'PRIMUM VIP',label:'بريميوم VIP'}"), 'the primum chip is labelled in Arabic')
  assert.ok(!/label:'PRIMUM VIP'/.test(transit), 'no chip prints the railway spelling at a person')
  const day = readFileSync(new URL('../src/utils/enrDay.js', import.meta.url), 'utf8')
  assert.ok(day.includes("'PRIMUM VIP'"), 'the reader keeps the railway spelling, which is why the id must too')
})
