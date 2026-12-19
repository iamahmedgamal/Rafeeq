import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTransportIndex, parseTransportIndex, TRANSPORT_INDEX_CACHE } from '../src/utils/transportIndexSource.js'

// 18 Dec 2026: the index used to be imported from the build, so the seats and prices a person saw were the ones
// frozen on build day. It now comes from the network with the bundled copy as the offline answer. These are the
// three cases that matter: network answers, network fails, no network at all.
const good = { meta: {}, buses: { dates: ['2026-12-19'], sets: { '2026-12-19': { travelDate: '2026-12-19' } } }, trains: { origins: [] } }
const older = { meta: {}, buses: { dates: ['2026-12-17'], sets: { '2026-12-17': { travelDate: '2026-12-17' } } }, trains: { origins: [] } }
const memStorage = () => {
  const map = new Map()
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), _map: map }
}
const respond = (text, ok = true) => async () => ({ ok, text: async () => text })

test('network answers: the fresh index is used and cached on the device', async () => {
  const storage = memStorage()
  const out = await loadTransportIndex({ fetchImpl: respond(JSON.stringify(good)), storage, bundled: older })
  assert.equal(out.source, 'network')
  assert.equal(out.index.buses.dates[0], '2026-12-19')
  assert.ok(storage.getItem(TRANSPORT_INDEX_CACHE), 'the fresh index is kept for the next open')
})

test('network fails: the last good copy on the device is used, not the bundled one', async () => {
  const storage = memStorage()
  storage.setItem(TRANSPORT_INDEX_CACHE, JSON.stringify(good))
  const out = await loadTransportIndex({ fetchImpl: respond('', false), storage, bundled: older })
  assert.equal(out.source, 'cache')
  assert.equal(out.index.buses.dates[0], '2026-12-19')
})

test('no network and no cache: the bundled index is used and the screen still has data', async () => {
  const storage = memStorage()
  const out = await loadTransportIndex({ fetchImpl: async () => { throw new Error('offline') }, storage, bundled: older })
  assert.equal(out.source, 'bundled')
  assert.equal(out.index.buses.dates[0], '2026-12-17')
})

test('an HTML error page or a half-written document never becomes the index', async () => {
  const storage = memStorage()
  const out = await loadTransportIndex({ fetchImpl: respond('<html>502</html>'), storage, bundled: older })
  assert.equal(out.source, 'bundled')
  assert.equal(parseTransportIndex('{"buses":{}}'), null)
  assert.equal(parseTransportIndex('not json'), null)
})

// The screen side of the same decision: the prices section reads the index through the loader above, and the
// coverage line in the live-bus screen only appears when its build-time numbers describe the set actually read.
import { readFileSync } from 'node:fs'
const prices = readFileSync(new URL('../src/components/TransportPrices.jsx', import.meta.url), 'utf8')
const live = readFileSync(new URL('../src/components/BusLiveTrips.jsx', import.meta.url), 'utf8')

test('the prices section loads the index from the loader, keeping the bundled copy as the last answer', () => {
  assert.match(prices, /loadTransportIndex\(\{/)
  assert.match(prices, /bundled:\(\)=>import\('\.\.\/data\/transportPrices\.index\.json'\)/, 'the bundled index is still the fallback')
  assert.match(prices, /indexSource!=='network'/, 'the screen says when it is showing a saved copy')
})

test('the coverage line is hidden unless its numbers describe the set that was read', () => {
  assert.match(live, /coverageIsCurrent && <p data-testid="bus-fare-coverage"/, 'the paragraph is gated')
  assert.match(live, /newest === BUS_FARE_COVERAGE\.travelDate/, 'the gate compares the newest bus set to the coverage set')
})

test('rows for a set that came from the network are fetched, not taken from the build', () => {
  // The same file name can hold the build-day rows under a new date, so the bundle is only the fallback when the
  // index arrived from the network.
  assert.match(prices, /const chunkUrl=\(mode,file\)=>`\/data\/transportPrices\/\$\{encodeURIComponent\(mode\)\}\/\$\{encodeURIComponent\(file\)\}`/)
  // Three cases now, because only the header day ships inside the bundle: network first when the index came from the
  // network, the bundle when the chunk is in it, and the site when it is not (a day added after the build).
  assert.match(prices, /const rows=preferNetwork\s*\?\s*await fetchChunk\(mode,file\)\.catch\(fromBundle\)\s*:\s*loader\s*\?\s*await fromBundle\(\)\s*:\s*await fetchChunk\(mode,file\)/)
  assert.match(prices, /loadChunk\(snapshotKey\(index,mode,dates\.travelDate\),mode,entry\.file,indexSource==='network'\)/)
  assert.match(prices, /if\(!Array\.isArray\(rows\)\)throw new Error\('chunk is not a row list'\)/, 'a non-list answer is refused')
})

test('a slow answer times out and falls back instead of leaving the screen waiting', async () => {
  // A phone on a slow network must not sit on an empty screen: ten seconds is the ceiling, then the copy on the
  // device and then the bundled index answer. The fake below never answers on its own — only the abort ends it.
  const storage = memStorage()
  const hang = (url, opts = {}) => new Promise((_, reject) => {
    opts.signal?.addEventListener('abort', () => reject(new Error('aborted')))
  })
  const started = Date.now()
  const out = await loadTransportIndex({ fetchImpl: hang, storage, bundled: older, timeoutMs: 60 })
  assert.equal(out.source, 'bundled')
  assert.equal(out.index.buses.dates[0], '2026-12-17')
  assert.ok(Date.now() - started < 2000, 'the loader returned on the timeout, not on the network')
})

test('an answer larger than the ceiling is refused, not parsed', async () => {
  // A valid index padded past the ceiling: without the cap this would parse and be used, so the test has teeth.
  const storage = memStorage()
  const padded = JSON.stringify(good) + ' '.repeat(5000)
  const out = await loadTransportIndex({ fetchImpl: respond(padded), storage, bundled: older, maxBytes: 1000 })
  assert.equal(out.source, 'bundled', 'the oversized answer must not be used')
  const fine = await loadTransportIndex({ fetchImpl: respond(JSON.stringify(good)), storage: memStorage(), bundled: older, maxBytes: 1000 })
  assert.equal(fine.source, 'network', 'the same answer under the ceiling is used')
})
