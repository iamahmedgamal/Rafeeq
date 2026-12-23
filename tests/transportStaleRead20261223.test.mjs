// 23 Dec 2026, independent review: the nightly refresh can stop without an error - a missed dispatch, a dead scheduler -
// and the only sign was a day that stayed the same. The index now carries meta.readFinishedAt, and the screen says so
// when the newest read in it is more than 26 hours old.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readAgeHours, readIsStale, STALE_READ_HOURS } from '../src/utils/transportPriceDates.js'

const at = iso => ({ meta: { readFinishedAt: iso } })
const hoursAfter = (iso, hours) => Date.parse(iso) + hours * 3600000

test('a read 27 hours old is called stale, and one 20 hours old is not', () => {
  const stamp = '2026-12-23T02:56:45.721Z'
  assert.equal(readIsStale(at(stamp), hoursAfter(stamp, 27)), true, '27 hours must warn')
  assert.equal(readIsStale(at(stamp), hoursAfter(stamp, 20)), false, '20 hours must stay quiet')
  assert.equal(readAgeHours(at(stamp), hoursAfter(stamp, 27)), 27)
  // The boundary is the documented 26 hours: one missed nightly read plus slack, not a second night.
  assert.equal(STALE_READ_HOURS, 26)
  assert.equal(readIsStale(at(stamp), hoursAfter(stamp, 26)), false, 'exactly at the limit is not stale')
  assert.equal(readIsStale(at(stamp), hoursAfter(stamp, 26.5)), true, 'past the limit is stale')
})

test('a file with no stamp is not called stale, and does not pretend to be fresh either', () => {
  // An older index has no readFinishedAt. Warning "27 hours old" about a file that never said when it was read would be
  // inventing a number; the screen keeps its existing date lines instead.
  assert.equal(readAgeHours({ meta: {} }, Date.now()), null)
  assert.equal(readIsStale({ meta: {} }, Date.now()), false)
  assert.equal(readAgeHours({}, Date.now()), null)
})

test('the published index carries the stamp, taken from the sets', async () => {
  const fs = await import('node:fs')
  const idx = JSON.parse(fs.readFileSync(new URL('../public/data/transport-prices.index.json', import.meta.url), 'utf8'))
  const stamp = idx?.meta?.readFinishedAt
  assert.ok(stamp, 'the index carries no readFinishedAt')
  assert.ok(Number.isFinite(Date.parse(stamp)), `readFinishedAt is not a time: ${stamp}`)
  const stamps = [
    ...(idx.buses?.dates || []).map(day => Date.parse(idx.buses.sets[day]?.readFinishedAt)),
    ...Object.values(idx.meta?.sets?.trainsByDate || {}).map(set => Date.parse(set?.readFinishedAt)),
  ].filter(Number.isFinite)
  assert.equal(Date.parse(stamp), Math.max(...stamps), 'the stamp is not the newest read in the file')
})
