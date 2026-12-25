import test from 'node:test'
import assert from 'node:assert/strict'
import { keepNewest } from '../scripts/sync-bundle-transport.mjs'

// The bundle sync rebuilt the train header from the newest day it carried, while the bus header kept the baseline day:
// the same index said 26 Dec for the trains and 25 Dec for the buses, and the fix in transport-fetch was undone by the
// next build (Ahmed, 25 Dec 2026: one day in one file).
const set = (rows, files) => ({ travelDate: '2026-12-25', fetchedAt: '2026-12-24', rows, complete: true, files })
const file = (name, rows) => ({ originAr: 'القاهرة', name, rows, sha256: 'a'.repeat(64) })

function index() {
  return {
    meta: {
      sets: {
        buses: { travelDate: '2026-12-25', fetchedAt: '2026-12-24' },
        busesByDate: {
          '2026-12-25': { travelDate: '2026-12-25', rows: 10 },
          '2026-12-26': { travelDate: '2026-12-26', rows: 12 },
        },
        trains: { travelDate: '2026-12-26', fetchedAt: '2026-12-25' },
        trainsByDate: {
          '2026-12-25': set(10, [file('train-1225-01.json', 10)]),
          '2026-12-26': set(12, [file('train-1226-01.json', 12)]),
        },
      },
    },
    buses: { dates: ['2026-12-25', '2026-12-26'], total: 22, sets: { '2026-12-25': { total: 10 }, '2026-12-26': { total: 12 } } },
    trains: { dates: ['2026-12-25', '2026-12-26'], total: 22, origins: [], sets: {} },
  }
}

test('the bundle names one day: the train header follows the bus header, not the newest day it carries', () => {
  const out = keepNewest(index(), { buses: 2, trains: 2, today: '2026-12-25' })
  assert.equal(out.meta.sets.buses.travelDate, '2026-12-25')
  assert.equal(out.meta.sets.trains.travelDate, out.meta.sets.buses.travelDate, 'the two headers name the same day')
  assert.equal(out.meta.sets.trains.travelDate, '2026-12-25')
  // The header still names that day's own files, and the total is still every row the bundle carries.
  assert.deepEqual(out.trains.origins.map(o => o.file), ['train-1225-01.json'])
  assert.equal(out.trains.total, 22)
})
