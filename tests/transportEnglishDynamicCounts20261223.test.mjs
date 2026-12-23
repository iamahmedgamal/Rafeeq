// The English gate compares keys, not renders, so three transport strings that were assembled at the call site stayed
// Arabic on an English screen: the duration unit, the station count and the live seat suffix. Each now goes through a
// function that takes the reader's language, and this runs those functions instead of matching their source (23 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { countIn, STATION_COUNT, arabicCount } from '../src/utils/arabicCount.js'
import { seatsLine, seatCountsLine } from '../src/utils/liveBusTrips.js'

const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('a station count follows the reader, and Arabic keeps its own grammar', () => {
  assert.equal(countIn('en', 1, STATION_COUNT, { one: 'station', many: 'stations' }), '1 station')
  assert.equal(countIn('en', 3, STATION_COUNT, { one: 'station', many: 'stations' }), '3 stations')
  assert.equal(countIn('en', 17, STATION_COUNT, { one: 'station', many: 'stations' }), '17 stations')
  assert.equal(countIn('ar', 3, STATION_COUNT), arabicCount(3, STATION_COUNT), 'Arabic still goes through the count table')
  assert.match(countIn('ar', 3, STATION_COUNT), /محطات/)
  assert.equal(countIn('en', 'x', STATION_COUNT, { one: 'station', many: 'stations' }), '0 stations')
})

test('the live seat lines follow the reader', () => {
  assert.equal(seatsLine(1, 40, 'en'), '1 seat left of 40')
  assert.equal(seatsLine(7, null, 'en'), '7 seats left')
  assert.equal(seatsLine(0, 40, 'en'), 'Sold out')
  assert.match(seatsLine(7, 40, 'ar'), /فاضل/)
  assert.equal(seatCountsLine({ free: 3, taken: 5, total: 40 }, 'en'), '3 seats left · 5 booked of 40')
  assert.equal(seatCountsLine({}, 'en'), 'Availability is not confirmed')
  assert.match(seatCountsLine({ free: 3, total: 40 }, 'ar'), /فاضل/)
})

test('the transport screen no longer builds the duration or the station count inline', () => {
  assert.doesNotMatch(transit, /~\{brtSolved\.minutes\}\{" "\}\{ts\("دقيقة"\)\}/, 'the duration is still assembled at the call site')
  assert.doesNotMatch(transit, /arabicCount\(brtSolved\.count,STATION_COUNT\)/, 'the station count still ignores the language')
  assert.match(transit, /ts\("\{minutes\} دقيقة", \{minutes: brtSolved\.minutes\}\)/, 'the duration does not go through the dictionary')
  assert.equal((transit.match(/countIn\(lang,/g) || []).length >= 4, true, 'not every transport count follows the reader')
})
