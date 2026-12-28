// 28 Dec 2026 (Ahmed, through main): the transport has to run for years without anyone opening anything.
//
// Two promises are tested here. The guard reads the index the site serves and fails when today or tomorrow is missing -
// it never repairs, because a guard that quietly fixes what it finds is a guard nobody hears. And a snapshot about to
// be published keeps every day main already publishes, so a repair for today can never cost yesterday.
import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, cairoToday, transportDayGaps } from '../scripts/check-transport-days.mjs'
import { mergeDays } from '../scripts/merge-main-days.mjs'

const index = (buses, trains) => ({
  buses: { sets: Object.fromEntries(buses.map(([day, rows]) => [day, { rows }])), dates: buses.map(([day]) => day), total: buses.reduce((n, [, rows]) => n + rows, 0) },
  trains: { sets: Object.fromEntries(trains.map(([day, rows]) => [day, { rows }])), dates: trains.map(([day]) => day), total: trains.reduce((n, [, rows]) => n + rows, 0) },
  meta: { sets: {} },
})

test('a served day and the day after it are the whole pass', () => {
  const day = '2026-12-28'
  const report = transportDayGaps(index([[day, 992], [addDays(day, 1), 640]], [[day, 19922], [addDays(day, 1), 19900]]), { today: day, days: 2 })
  assert.deepEqual(report.problems, [])
  assert.deepEqual(report.wanted, [day, addDays(day, 1)])
})

test('tomorrow missing is a failure, and it names the kind and the day', () => {
  const day = '2026-12-28'
  const report = transportDayGaps(index([[day, 992]], [[day, 19922]]), { today: day, days: 2 })
  assert.deepEqual(report.problems, [
    { kind: 'buses', day: addDays(day, 1), why: 'no set for this day' },
    { kind: 'trains', day: addDays(day, 1), why: 'no set for this day' },
  ])
})

test('a set with no rows is not a served day, and a day the index forgets to list is caught too', () => {
  const day = '2026-12-28'
  const empty = index([[day, 0], [addDays(day, 1), 10]], [[day, 5], [addDays(day, 1), 5]])
  assert.deepEqual(transportDayGaps(empty, { today: day, days: 2 }).problems[0], { kind: 'buses', day, why: 'the set has no rows' })
  const unlisted = index([[day, 10], [addDays(day, 1), 10]], [[day, 5], [addDays(day, 1), 5]])
  unlisted.buses.dates = [day]
  assert.deepEqual(transportDayGaps(unlisted, { today: day, days: 2 }).problems, [{ kind: 'buses', day: addDays(day, 1), why: 'the set exists but the index does not list the day' }])
})

test('Cairo today is a Cairo day, not a UTC one', () => {
  // 22:30 UTC on the 27th is already the 28th in Cairo (UTC+2).
  assert.equal(cairoToday(new Date('2026-12-27T22:30:00Z')), '2026-12-28')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
})

test('a snapshot keeps the days main publishes, and the day it read still wins', () => {
  const main = {
    buses: { sets: { '2026-12-27': { rows: 615 }, '2026-12-28': { rows: 636 } }, dates: ['2026-12-27', '2026-12-28'], total: 1251 },
    trains: { sets: { '2026-12-27': { rows: 19913 }, '2026-12-28': { rows: 19922 } }, dates: ['2026-12-27', '2026-12-28'], total: 39835 },
    meta: { sets: { busesByDate: { '2026-12-27': { rows: 615 }, '2026-12-28': { rows: 636 } }, trainsByDate: { '2026-12-27': { rows: 19913 } } } },
  }
  const snapshot = {
    buses: { sets: { '2026-12-28': { rows: 992 } }, dates: ['2026-12-28'], total: 992 },
    trains: { sets: { '2026-12-28': { rows: 19922 } }, dates: ['2026-12-28'], total: 19922 },
    meta: { sets: { busesByDate: { '2026-12-28': { rows: 992 } }, trainsByDate: { '2026-12-28': { rows: 19922 } } } },
  }
  const { index: merged, added } = mergeDays(main, snapshot)
  assert.deepEqual(added.sort(), ['buses 2026-12-27', 'trains 2026-12-27'])
  assert.deepEqual(merged.buses.dates, ['2026-12-27', '2026-12-28'])
  assert.equal(merged.buses.total, 1607, 'the total is the sum of the days it now holds')
  assert.equal(merged.buses.sets['2026-12-28'].rows, 992, 'the day this run read is the one that changes')
  assert.equal(merged.buses.sets['2026-12-27'].rows, 615, 'the day main publishes is kept as main had it')
  assert.deepEqual(merged.meta.sets.busesByDate['2026-12-27'], { rows: 615 }, 'the per-day figures follow the set')
  // Running it again changes nothing: the merge is idempotent, so a checkpoint after every operator costs nothing.
  assert.deepEqual(mergeDays(main, merged).added, [])
})
