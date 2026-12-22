import test from 'node:test'
import assert from 'node:assert/strict'
import { priceSets } from '../src/utils/transportPriceDates.js'

// Ahmed's ruling, 22 Dec 2026: the section opens on today for both kinds. The bus picker already did; the train
// picker preferred the newest complete set, so on the morning of the 22nd the buses section opened on the 22nd and the
// trains section on the 23rd - two days on two screens that look like one screen. The default is now one rule.
const trainSet = (date, rows) => ({ travelDate: date, fetchedAt: '2026-12-21', fetchedFrom: date, fetchedTo: date, readStartedAt: `${date}T00:00:00+02:00`, readFinishedAt: `${date}T00:10:00+02:00`, complete: true, rows, total: rows, files: [] })
const index = {
  meta: {
    travelDateBuses: '2026-12-22',
    travelDateTrains: '2026-12-23',
    sets: {
      buses: { '2026-12-22': { travelDate: '2026-12-22', fetchedAt: '2026-12-21', total: 10 }, '2026-12-23': { travelDate: '2026-12-23', fetchedAt: '2026-12-21', total: 10 } },
      trainsByDate: { '2026-12-22': trainSet('2026-12-22', 19888), '2026-12-23': trainSet('2026-12-23', 18804) }
    }
  },
  buses: { dates: ['2026-12-22', '2026-12-23'], sets: { '2026-12-22': { travelDate: '2026-12-22', fetchedAt: '2026-12-21', total: 10 }, '2026-12-23': { travelDate: '2026-12-23', fetchedAt: '2026-12-21', total: 10 } } },
  trains: { total: 38692, dates: ['2026-12-22', '2026-12-23'], sets: { '2026-12-22': trainSet('2026-12-22', 19888), '2026-12-23': trainSet('2026-12-23', 18804) } }
}

test('both sections open on today, not on two different days', () => {
  const sets = priceSets(index, '2026-12-22')
  assert.equal(sets.buses.travelDate, '2026-12-22')
  assert.equal(sets.trains.travelDate, '2026-12-22', 'the trains section opened on another day than the buses section')
  assert.equal(sets.disagree, false)
})

test('a day the index does not carry falls back to the newest set, and says the two disagree', () => {
  const sets = priceSets(index, '2026-12-25')
  assert.equal(sets.trains.travelDate, '2026-12-23')
  assert.equal(sets.buses.travelDate, '2026-12-23')
})
