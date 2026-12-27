// A writer may not publish "this day is complete" when the operator's own network says it is not.
//
// 25 Dec 2026: a partial Go Bus reader handed the index a finished mark, the day cleared the old 90%-of-widest test,
// and the index said complete:true with Go Bus holding 42 of its 57 origins. It was caught only because the recompute
// ran afterwards. A protection that depends on the next step happening is not a protection, so the rule now lives in
// two places that cannot be skipped: the writer judges the day with the same per-operator network it publishes, and it
// refuses outright when any day still claims complete below that network.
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

const SJ = 'Super Jet (Arab Union for Land Transport)'
const GJ = 'Go Bus'
const HJ = 'High Jet'
const BB = 'Blue Bus'
// The operators' own sellable-station counts, as meta.busesNetwork carries them.
const NETWORK = { [SJ]: 56, [GJ]: 57, [HJ]: 7, [BB]: 3 }

const rowsFor = (operator, count, date = DAY) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${operator}-${i}-${date}`,
    operator,
    origin: `${operator}-${i}`,
    originAr: `${operator}-${i}`,
    destination: 'الغردقة',
    destinationAr: 'الغردقة',
    serviceClass: 'vip',
    priceTravelDate: date,
    priceFetchedAt: '2026-12-25',
    startFrom: 100,
    departureCount: 1,
  }))

function seed(index) {
  const out = mkdtempSync(join(tmpdir(), 'web-floor-'))
  mkdirSync(join(out, 'transportPrices', 'bus'), { recursive: true })
  writeFileSync(join(out, 'transport-prices.index.json'), JSON.stringify(index))
  return out
}

const emptyIndex = (network) => ({
  meta: { busesNetwork: { operators: network, total: Object.values(network).reduce((n, v) => n + v, 0), readAt: '2026-12-25T05:00:00Z' } },
  trains: { total: 0, origins: [] },
  buses: { dates: [], total: 0, sets: {} },
})

test('the writer judges a day against the operator network it publishes, not only the row share', async () => {
  // 123 origins - the old sellable-station floor is met, every operator is present and the day is the widest in the
  // index, so the old rule called it whole. Go Bus is at 50 of its 57: the per-operator rule is the only one that sees
  // it, and the writer must apply that rule itself.
  const out = seed(emptyIndex(NETWORK))
  const plan = [[SJ, 63], [GJ, 50], [HJ, 7], [BB, 3]]
  for (const [operator, count] of plan) {
    await writeWebShape(out, 'bus', DAY, rowsFor(operator, count), '2026-12-25T05:00:00Z', { key: operator, rows: count, finished: true, done: true })
  }
  const index = JSON.parse(readFileSync(join(out, 'transport-prices.index.json'), 'utf8'))
  const day = index.buses.sets[DAY]
  assert.equal(day.origins.length, 123)
  assert.equal(day.complete, false, 'Go Bus at 50 of 57 was published as a whole day')
  assert.equal(index.meta.sets.busesByDate[DAY].complete, false, 'the dated copy kept the false claim')
})

test('a whole day - every operator at its own count - is still written complete', async () => {
  // The refusal must not turn every day incomplete: the same writer, with the counts the network names, says true.
  const out = seed(emptyIndex(NETWORK))
  const plan = [[SJ, 56], [GJ, 57], [HJ, 7], [BB, 3]]
  for (const [operator, count] of plan) {
    await writeWebShape(out, 'bus', DAY, rowsFor(operator, count), '2026-12-25T05:00:00Z', { key: operator, rows: count, finished: true, done: true })
  }
  const index = JSON.parse(readFileSync(join(out, 'transport-prices.index.json'), 'utf8'))
  assert.equal(index.buses.sets[DAY].complete, true)
  assert.equal(index.meta.sets.busesByDate[DAY].complete, true)
})

test('a day that claims complete below the network is corrected, never carried', async () => {
  // The stale claim is on another day, in the dated map a reader uses: the writer re-judges every day it publishes, so
  // the label must not survive the write. 26 Dec 2026: the writer stopped refusing (applyBusCompleteness corrects the
  // flag instead), so this asserts the correction rather than the rejection - the guarantee is the same one: no day is
  // published saying complete while its network says it is not.
  const stale = emptyIndex(NETWORK)
  stale.meta.sets = { busesByDate: { '2026-12-25': { travelDate: '2026-12-25', rows: 12, complete: true } } }
  const out = seed(stale)

  await writeWebShape(out, 'bus', DAY, rowsFor(GJ, 57), '2026-12-25T05:00:00Z', { key: GJ, rows: 57, finished: true, done: true })
  const index = JSON.parse(readFileSync(join(out, 'transport-prices.index.json'), 'utf8'))
  // 26 Dec 2026: this loop only asserted that a set existed, so a day published complete with half of an operator
  // passed. It checks the rule now: every operator the network names has at least its own count of origins in that
  // day's set, which is the same floor markBusDayComplete uses.
  for (const [day, entry] of Object.entries(index.meta.sets.busesByDate || {})) {
    if (entry.complete !== true) continue
    const set = index.buses.sets[day]
    assert.ok(set, `the index published ${day} as complete without a set to judge it by`)
    const origins = set.origins || []
    for (const [operator, need] of Object.entries(NETWORK)) {
      const have = origins.filter(origin => String(origin).startsWith(operator + '-')).length
      assert.ok(have >= need, `${day} is published complete with ${operator} at ${have}/${need}`)
    }
  }
  const carried = index.meta.sets.busesByDate['2026-12-25']
  assert.ok(!carried || carried.complete === false, 'a 12-row day kept the complete label it was written with')
})
