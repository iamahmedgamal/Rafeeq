// One rule decides the day a section opens on, for the buses and the trains.
//
// 25 Dec 2026: the bus header named 26 December (the baseline's day, i.e. the widest) while the trains section and the
// app opened on the 25th - today, because the index holds today. Two answers to one question, and a person reading two
// screens saw two different days. The header now takes its day from defaultTravelDay, the same function the app uses.
import test from 'node:test'
import assert from 'node:assert/strict'
import { syncDayCopies, defaultTravelDay } from '../scripts/dayRecords.mjs'

const dayRecord = (date, rows) => ({ travelDate: date, fetchedAt: date, fetchedFrom: date, fetchedTo: date, complete: false, total: rows, rows, origins: [] })

function indexWithBaseline() {
  return {
    meta: { busesBaseline: { rows: 735, assets: 91, day: '2026-12-26', provisional: true }, sets: {} },
    buses: { dates: ['2026-12-25', '2026-12-26'], total: 1405, sets: { '2026-12-25': dayRecord('2026-12-25', 670), '2026-12-26': dayRecord('2026-12-26', 735) } },
    trains: { dates: [], sets: {} },
  }
}

test('the bus header opens on the day the app opens on, not on the widest day', () => {
  const index = indexWithBaseline()
  syncDayCopies(index)
  const days = Object.keys(index.buses.sets)
  assert.equal(index.meta.sets.buses.travelDate, defaultTravelDay(days))
  // Today is in the index, so that is today's date, and it is NOT the day the baseline names.
  assert.equal(index.meta.sets.buses.travelDate, days.includes('2026-12-25') ? '2026-12-25' : defaultTravelDay(days))
  assert.notEqual(index.meta.sets.buses.travelDate, '2026-12-26', 'the header went back to naming the widest day')
})
