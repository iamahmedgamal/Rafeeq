// A read that only answers part of the network must not publish a worse day.
//
// 25 Dec 2026: the source answered 217 of Go Bus's 538 rows and failed the other 2,662 station pairs with HTTP 500.
// The operator's set is rewritten whole, so publishing that read would have deleted every origin it could not re-read -
// a failure at the operator's end costing the person data they already had. A station that answered is replaced; a
// station that did not keeps its rows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { writeWebShape } from '../scripts/transport-fetch.mjs'
import { todayCairo } from '../scripts/dayRecords.mjs'
// 27 Dec 2026: this fixture named the 26th as the day being written, and the 26th became a past day overnight, so
// prunePastDays dropped the set the test then read. The day is today now, which is the day a writer is ever given.
const DAY = todayCairo()

const row = (origin, operator, extra = {}) => ({
  id: `${operator}-${origin}-${extra.destination || 'x'}`,
  operator,
  origin,
  originAr: origin,
  destination: extra.destination || 'الغردقة',
  destinationAr: extra.destination || 'الغردقة',
  serviceClass: 'vip',
  priceTravelDate: DAY,
  priceFetchedAt: '2026-12-25',
  startFrom: 100,
  departureCount: 3,
})

async function seed() {
  const out = mkdtempSync(join(tmpdir(), 'web-'))
  mkdirSync(join(out, 'transportPrices', 'bus'), { recursive: true })
  writeFileSync(join(out, 'transport-prices.index.json'), JSON.stringify({ meta: {}, trains: { total: 0, origins: [] }, buses: { dates: [], total: 0, sets: {} } }))
  // The day as it stands: two origins, 3 + 2 rows.
  const previous = [row('الجيزة', 'Go Bus'), row('الجيزة', 'Go Bus', { destination: 'دهب' }), row('الجيزة', 'Go Bus', { destination: 'قنا' }), row('دهب', 'Go Bus'), row('دهب', 'Go Bus', { destination: 'قنا' })]
  await writeWebShape(out, 'bus', DAY, previous, '2026-12-25T05:00:00Z', { key: 'gobus', rows: previous.length, finished: true, done: true })
  return out
}

test('a station that did not answer keeps the rows it already had', async () => {
  const out = await seed()
  const before = JSON.parse(readFileSync(join(out, 'transport-prices.index.json'), 'utf8'))
  const beforeDay = before.buses.sets[DAY]
  assert.equal(beforeDay.total, 5)
  assert.equal(beforeDay.origins.length, 2)

  // The partial read: الجيزة answers with one row, دهب does not answer at all.
  const partial = [row('الجيزة', 'Go Bus', { destination: 'الغردقة' })]
  await writeWebShape(out, 'bus', DAY, partial, '2026-12-25T10:00:00Z', { key: 'gobus', rows: 1, finished: true, done: true, answered: ['الجيزة'] })

  const after = JSON.parse(readFileSync(join(out, 'transport-prices.index.json'), 'utf8'))
  const day = after.buses.sets[DAY]
  const byOrigin = Object.fromEntries(day.origins.map(o => [o.origin, o.rows]))
  assert.equal(byOrigin['دهب'], 2, 'the station that did not answer lost its rows')
  assert.equal(byOrigin['الجيزة'], 1, 'the station that answered was not replaced')
  assert.equal(day.total, 3, 'the total is the answered station plus the carried-over one')
  // Every origin the index names still has its file on disk.
  for (const entry of day.origins) {
    const rows = JSON.parse(readFileSync(join(out, 'transportPrices', 'bus', entry.file), 'utf8'))
    assert.equal(rows.length, entry.rows, `${entry.file} does not hold what the index promises`)
  }
})

test('a full read replaces the whole operator set, as before', async () => {
  const out = await seed()
  const full = [row('الجيزة', 'Go Bus'), row('دهب', 'Go Bus')]
  await writeWebShape(out, 'bus', DAY, full, '2026-12-25T10:00:00Z', { key: 'gobus', rows: 2, finished: true, done: true })
  const after = JSON.parse(readFileSync(join(out, 'transport-prices.index.json'), 'utf8'))
  assert.equal(after.buses.sets[DAY].total, 2)
})
