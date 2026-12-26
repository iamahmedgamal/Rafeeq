import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchSuperJet, fetchHighJet, markBusDayComplete } from '../scripts/transport-fetch.mjs'
import { assetsTarget } from '../scripts/readPlan.mjs'

// 26 Dec 2026 (main): «شبكة الـ١٢٣ من المصدر» و«SOURCES.highjet.stops الميت». The 123 sellable stations (Go Bus 57,
// Super Jet 56, High Jet 7, Blue Bus 3) were measured from the operators' own answers on 25 Dec, but only three of the
// four readers wrote a network: Super Jet's 56 lived in the index as a number nobody could reproduce, and High Jet's 7
// came from the stop names that happened to appear on routes, while the station list the config has always carried was
// never read. A network that nothing reads is a number, and a number is what the completeness rule then measures days
// against.

const SUPERJET = 'Super Jet (Arab Union for Land Transport)'

function stubFetch(routes) {
  const seen = []
  globalThis.fetch = async (url) => {
    const text = String(url)
    seen.push(text)
    for (const [match, answer] of routes) {
      if (text.includes(match)) {
        if (answer instanceof Error) throw answer
        return { ok: answer.status === 200, status: answer.status, json: async () => answer.json }
      }
    }
    throw new Error('unexpected URL in test: ' + text)
  }
  return seen
}

test('Super Jet writes the network it counted from its own station list', async () => {
  stubFetch([
    ['/api/cities', { status: 200, json: { data: [
      { id: 1, name: 'القاهرة', stations: [{ id: 11, name: 'أ' }, { id: 12, name: 'ب' }] },
      { id: 2, name: 'الجيزة', stations: [{ id: 21, name: 'ج' }] },
      { id: 3, name: 'بلا محطات', stations: [] }
    ] } }],
    ['search-trips', { status: 200, json: { data: [{ tripTime: '2026-12-27T08:00:00', price: 120, bus_type: 'VIP', available_seats: 4 }] } }]
  ])
  const out = await fetchSuperJet('2026-12-27', 1)
  assert.equal(out.network?.[SUPERJET], 3, 'the network is the stations the operator lists, not a number from the index')
  assert.ok(out.rows.length > 0, 'the read still produces rows')
})

test('High Jet takes its network from its station list, not from the stops its routes happen to name', async () => {
  stubFetch([
    ['routes.php', { status: 200, json: { data: [{ id: 1, stops: [
      { route_stop_id: 1, stop_name: 'Cairo', sequence_order: 1 },
      { route_stop_id: 2, stop_name: 'Hurghada', sequence_order: 2 }
    ] }] } }],
    // Seven stations on the operator's own list; only two of them appear on a route.
    ['stops.php', { status: 200, json: { data: [1, 2, 3, 4, 5, 6, 7].map(id => ({ stop_id: id, stop_name: 'stop ' + id })) } }],
    ['trips.php', { status: 200, json: [{ departure_time: '08:00', base_price: 400, route_id: 1,
      fare_bands: [{ price: 400, boarding_route_stop_ids: [1], alighting_route_stop_ids: [2] }] }] }]
  ])
  const out = await fetchHighJet('2026-12-27')
  assert.equal(out.network?.['High Jet'], 7, 'the station list is the network, not the two stops a route names')
  assert.ok(out.rows.length > 0, 'the read still produces rows')
})

test('a station list that does not answer falls back to the route names instead of failing the day', async () => {
  stubFetch([
    ['routes.php', { status: 200, json: { data: [{ id: 1, stops: [
      { route_stop_id: 1, stop_name: 'Cairo', sequence_order: 1 },
      { route_stop_id: 2, stop_name: 'Hurghada', sequence_order: 2 }
    ] }] } }],
    ['stops.php', { status: 500, json: null }],
    ['trips.php', { status: 200, json: [{ departure_time: '09:00', base_price: 300, route_id: 1,
      fare_bands: [{ price: 300, boarding_route_stop_ids: [1], alighting_route_stop_ids: [2] }] }] }]
  ])
  const out = await fetchHighJet('2026-12-27')
  assert.equal(out.network?.['High Jet'], 2, 'without the station list the route names are the count that is left')
  assert.ok(out.rows.length > 0, 'a missing yardstick must not cost the day its rows')
})

test('the floor a day is measured against is the network, not a number typed into the code', () => {
  const day = {
    travelDate: '2026-12-27',
    total: 200,
    complete: false,
    origins: [
      ...Array.from({ length: 10 }, (_, i) => ({ origin: 'g' + i, operator: 'Go Bus', rows: 10 })),
      ...Array.from({ length: 2 }, (_, i) => ({ origin: 'b' + i, operator: 'Blue Bus', rows: 10 }))
    ]
  }
  // A network of 12 stations: a day that holds all twelve is complete, and the old typed 123 would have refused it.
  const small = { '2026-12-27': JSON.parse(JSON.stringify(day)) }
  const smallResult = markBusDayComplete(small, ['Go Bus', 'Blue Bus'], null, { network: { 'Go Bus': 10, 'Blue Bus': 2 } })
  assert.equal(small['2026-12-27'].complete, true, 'the floor follows the network the readers counted')
  assert.equal(smallResult.baseline.assets, 12, 'the reference carries the network it was judged against')
  // The same day against a network that says Go Bus sells from 20 stations: not complete, because it is not.
  const big = { '2026-12-27': JSON.parse(JSON.stringify(day)) }
  markBusDayComplete(big, ['Go Bus', 'Blue Bus'], null, { network: { 'Go Bus': 20, 'Blue Bus': 2 } })
  assert.equal(big['2026-12-27'].complete, false, 'a day short of the network is short, whatever the rows say')
})

test('the read plan targets the network the index counted, and the typed floor only when there is none', () => {
  const withNetwork = { meta: { busesNetwork: { operators: { 'Go Bus': 57 }, total: 57 } }, buses: { sets: { '2026-12-27': { origins: new Array(40).fill({ origin: 'x' }) } } } }
  assert.equal(assetsTarget(withNetwork), 57, 'the network is the target')
  const withoutNetwork = { meta: {}, buses: { sets: { '2026-12-27': { origins: new Array(40).fill({ origin: 'x' }) } } } }
  assert.equal(assetsTarget(withoutNetwork), 123, 'an index that never read a network still has the old floor')
})
