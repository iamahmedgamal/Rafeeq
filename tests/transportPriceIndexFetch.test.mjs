import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  PRICE_INDEX_TIMEOUT_MS,
  isValidPriceIndex,
  readStoredPriceIndex,
  refreshPriceIndex,
} from '../src/utils/transportPriceIndex.js'

// The bundled copy the app ships with, read the way the app's own components import it.
const BUNDLED_PRICE_INDEX = JSON.parse(readFileSync(new URL('../src/data/transportPrices.index.json', import.meta.url), 'utf8'))
const bundled = BUNDLED_PRICE_INDEX

// A store shaped like localStorage, so the cache path is exercised without a browser.
const makeStore = () => {
  const map = new Map()
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    size: () => map.size,
  }
}
const jsonResponse = (data, { status = 200, etag = 'v1' } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: name => (String(name).toLowerCase() === 'etag' ? etag : null) },
  json: async () => data,
})
const countRows = index => Number(index.trains.total) + Object.values(index.buses.sets).reduce((n, set) => n + Number(set.total || 0), 0)

test('a 500 leaves the bundled copy on screen and says the refresh failed', async () => {
  const store = makeStore()
  const result = await refreshPriceIndex({ bundled, fetchImpl: async () => jsonResponse({}, { status: 500 }), store, now: () => 1_000_000 })
  assert.equal(result.data, BUNDLED_PRICE_INDEX)
  assert.equal(result.source, 'bundled')
  assert.match(String(result.failed), /HTTP 500/)
  assert.equal(store.size(), 0, 'a failed refresh writes nothing')
})

test('a body that is not the price index leaves the bundled copy in place', async () => {
  const store = makeStore()
  const bad = await refreshPriceIndex({ bundled, fetchImpl: async () => jsonResponse({ hello: 'world' }), store, now: () => 1_000_000 })
  assert.equal(bad.data, BUNDLED_PRICE_INDEX)
  assert.match(String(bad.failed), /not the price index/)

  const broken = await refreshPriceIndex({ bundled, fetchImpl: async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new Error('Unexpected token <') } }), store, now: () => 1_000_000 })
  assert.equal(broken.data, BUNDLED_PRICE_INDEX)
  assert.match(String(broken.failed), /Unexpected token/)
})

test('a valid newer index replaces the bundled one and is stored for the next open', async () => {
  const store = makeStore()
  const fresher = JSON.parse(JSON.stringify(BUNDLED_PRICE_INDEX))
  fresher.meta.travelDate = '2026-12-18'
  const result = await refreshPriceIndex({ bundled, fetchImpl: async () => jsonResponse(fresher), store, now: () => 1_000_000 })
  assert.equal(result.source, 'network')
  assert.equal(result.data.meta.travelDate, '2026-12-18')
  const stored = readStoredPriceIndex(store)
  assert.equal(stored.data.meta.travelDate, '2026-12-18')
  assert.equal(stored.etag, 'v1')
})

test('a request that never answers still gives the bundled copy back, on the timeout', async () => {
  const store = makeStore()
  const started = Date.now()
  const result = await refreshPriceIndex({ bundled, fetchImpl: () => new Promise(() => {}), store, now: () => 1_000_000, timeoutMs: 40 })
  assert.equal(result.data, BUNDLED_PRICE_INDEX)
  assert.match(String(result.failed), /timeout/)
  assert.ok(Date.now() - started < 2000, 'the timeout is the timer, not the fetch honouring an abort')
  assert.ok(PRICE_INDEX_TIMEOUT_MS >= 1000, 'the shipped timeout stays a network timeout, not a test value')
})

test('a second open inside the window sends no request at all', async () => {
  const store = makeStore()
  let calls = 0
  const fetchImpl = async () => { calls += 1; return jsonResponse(BUNDLED_PRICE_INDEX) }
  await refreshPriceIndex({ fetchImpl, store, now: () => 1_000_000 })
  const second = await refreshPriceIndex({ fetchImpl, store, now: () => 1_000_000 + 60_000 })
  assert.equal(calls, 1, 'the second open reads the stored copy instead of the network')
  assert.equal(second.skipped, 'fresh')
  assert.equal(second.source, 'cache')
})

test('a 304 keeps what we already had and sends the stored ETag', async () => {
  const store = makeStore()
  await refreshPriceIndex({ bundled, fetchImpl: async () => jsonResponse(BUNDLED_PRICE_INDEX, { etag: 'v9' }), store, now: () => 1_000_000 })
  let sent = null
  const later = await refreshPriceIndex({
    fetchImpl: async (url, init) => { sent = init; return { ok: false, status: 304, headers: { get: () => null }, json: async () => null } },
    store,
    now: () => 1_000_000 + 20 * 60 * 1000,
  })
  assert.equal(sent.headers['If-None-Match'], 'v9')
  assert.equal(sent.cache, 'no-cache')
  assert.equal(later.notModified, true)
  assert.equal(later.data.meta.travelDate, BUNDLED_PRICE_INDEX.meta.travelDate)
})

test('offline sends nothing and still has prices to show', async () => {
  const store = makeStore()
  let calls = 0
  const result = await refreshPriceIndex({ bundled, fetchImpl: async () => { calls += 1; return jsonResponse(BUNDLED_PRICE_INDEX) }, store, now: () => 1_000_000, online: false })
  assert.equal(calls, 0)
  assert.equal(result.skipped, 'offline')
  assert.equal(result.data, BUNDLED_PRICE_INDEX)
})

test('the served file and the bundled copy describe the same rows', () => {
  const served = JSON.parse(readFileSync(new URL('../public/transport-prices.index.json', import.meta.url), 'utf8'))
  assert.ok(isValidPriceIndex(served), 'the published file passes the shape guard')
  assert.deepEqual(served, BUNDLED_PRICE_INDEX, 'the published file is the bundled index, not a second version')
  assert.equal(countRows(served), countRows(BUNDLED_PRICE_INDEX))
  assert.ok(countRows(served) > 0)
})
