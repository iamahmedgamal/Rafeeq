// A baseline seeded under an older rule must not judge a newer one.
//
// 25 Dec 2026: meta.busesBaseline carried 89 assets from the "widest day" era. With meta.busesNetwork present, the new
// per-operator rule read that baseline back and marked both days complete - the floor had become the stale baseline's
// own count. This is the same shape as a guard that never fires: it ran, and it was measuring the wrong thing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { baselineOf } from '../scripts/dayBaseline.mjs'
import { markBusDayComplete } from '../scripts/transport-fetch.mjs'

const NETWORK = { operators: { 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56 } }

test('a stored baseline with no per-operator detail is ignored when the index publishes a network', () => {
  const stale = { rows: 707, assets: 89, day: '2026-12-26', origins: [] }
  const index = { meta: { busesBaseline: stale, busesNetwork: NETWORK } }
  assert.equal(baselineOf(index, 'buses'), null, 'the stale baseline was trusted as a reference')

  // The same baseline without a published network is still a reference: nothing newer contradicts it.
  assert.equal(baselineOf({ meta: { busesBaseline: stale } }, 'buses'), stale)
})

test('with the stale baseline gone, the day is judged by the operators own networks', () => {
  const sets = {
    '2026-12-26': {
      total: 707,
      complete: false,
      origins: [
        ...Array.from({ length: 41 }, (_, i) => ({ operator: 'Go Bus', origin: `g${i}`, rows: 3 })),
        ...Array.from({ length: 41 }, (_, i) => ({ operator: 'Super Jet (Arab Union for Land Transport)', origin: `s${i}`, rows: 3 })),
      ],
    },
  }
  markBusDayComplete(sets, ['Go Bus', 'Super Jet (Arab Union for Land Transport)'], null, { network: NETWORK.operators })
  assert.equal(sets['2026-12-26'].complete, false)
})
