import test from 'node:test'
import assert from 'node:assert/strict'
import { PACK_CACHE_NAME } from '../src/utils/packStore.js'
import { MANIFEST_KEY } from '../src/utils/packManifest.js'
import { createPackClient, validatePackBody, PACK_TTL_MS } from '../src/utils/packClient.js'

const mem = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }
const fakeCaches = () => {
  const files = new Map()
  const cache = {
    async match(key) { const hit = files.get(String(key)); return hit === undefined ? undefined : { ok: true, text: async () => hit } },
    async put(key, response) { files.set(String(key), await response.text()) },
    async delete(key) { return files.delete(String(key)) },
    async keys() { return [...files.keys()].map(url => ({ url })) }
  }
  return { files, async open(name) { assert.equal(name, PACK_CACHE_NAME); return cache }, async delete() { files.clear(); return true } }
}

const MANIFEST_URL = '/api/account?action=pack_manifest'
const packUrl = (name, version) => `/api/account?action=pack&name=${name}&v=${version}`
const V1 = 'aaaaaaaaaaaaaaaa'
const V2 = 'bbbbbbbbbbbbbbbb'
const manifest = (packs, publishedAt = '2026-12-06T12:00:00.000Z') => ({ ok: true, status: 200, json: async () => ({ schemaVersion: 1, publishedAt, packs }) })
const packBody = (name, version, rows) => ({ ok: true, status: 200, json: async () => ({ schemaVersion: 1, class: name, version, publishedAt: '2026-12-06T12:00:00.000Z', rows }) })
const notFound = { ok: false, status: 404, json: async () => ({ error: 'Not found' }) }

function makeFetch(routes) {
  const calls = []
  const fetch = async url => { calls.push(String(url)); const h = routes[String(url)]; if (!h) return notFound; return typeof h === 'function' ? h() : h }
  fetch.calls = calls
  return fetch
}
const makeClient = (routes, extra = {}) => {
  const storage = extra.storage || mem()
  const cachesRef = extra.cachesRef || fakeCaches()
  const fetch = makeFetch(routes)
  const client = createPackClient({ fetch, storage, cachesRef, now: extra.now || (() => 1000), estimate: extra.estimate, floorPublishedAt: extra.floorPublishedAt })
  return { client, storage, cachesRef, fetch }
}

test('the envelope is checked before anything else is trusted', () => {
  const good = { schemaVersion: 1, class: 'services', version: 'aa', publishedAt: '2026-12-06T12:00:00.000Z', rows: [] }
  assert.equal(validatePackBody('services', 'aa', good), null)
  assert.equal(validatePackBody('services', 'aa', { ...good, class: 'transitData' }), 'class')
  assert.equal(validatePackBody('services', 'aa', { ...good, version: 'bb' }), 'version')
  assert.equal(validatePackBody('services', 'aa', { ...good, schemaVersion: 2 }), 'schema')
  assert.equal(validatePackBody('services', 'aa', { ...good, publishedAt: 'x' }), 'publishedAt')
  assert.equal(validatePackBody('services', 'aa', { ...good, rows: undefined }), 'payload')
  assert.equal(validatePackBody('services', 'aa', null), 'shape')
})

test('first load fetches the manifest and the pack, the second load fetches nothing', async () => {
  const { client, fetch } = makeClient({
    [MANIFEST_URL]: manifest({ services: V1 }),
    [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }])
  })
  const first = await client.load('services')
  assert.equal(first.source, 'pack')
  assert.equal(first.stored, true)
  assert.deepEqual(first.value.rows, [{ id: 'a' }])
  assert.equal(fetch.calls.length, 2)
  const second = await client.load('services')
  assert.equal(second.source, 'stored')
  assert.deepEqual(second.value.rows, [{ id: 'a' }])
  assert.equal(fetch.calls.length, 2)
})

test('one manifest serves every class, and it is not fetched twice', async () => {
  const { client, fetch } = makeClient({
    [MANIFEST_URL]: manifest({ services: V1, transitData: V2 }),
    [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }]),
    [packUrl('transitData', V2)]: packBody('transitData', V2, [{ id: 'b' }])
  })
  await client.load('services')
  await client.load('transitData')
  assert.equal(fetch.calls.filter(u => u === MANIFEST_URL).length, 1)
  assert.equal(fetch.calls.length, 3)
})

test('a pack the caller refuses is not served, and the last good copy keeps serving', async () => {
  const storage = mem()
  const cachesRef = fakeCaches()
  const routes = { [MANIFEST_URL]: manifest({ services: V1 }), [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a', name: 'خدمة' }]) }
  const first = makeClient(routes, { storage, cachesRef })
  assert.equal((await first.client.load('services')).source, 'pack')

  // The owner publishes a new version whose rows are unusable.
  const routes2 = { [MANIFEST_URL]: manifest({ services: V2 }, '2026-12-06T13:00:00.000Z'), [packUrl('services', V2)]: packBody('services', V2, [{ id: 'a', name: null }]) }
  const second = makeClient(routes2, { storage, cachesRef, now: () => 1000 + 24 * 3600e3 + 1 })
  const result = await second.client.load('services', { accept: body => body.rows.every(row => typeof row.name === 'string') })
  assert.equal(result.source, 'previous')
  assert.equal(result.version, V1)
  assert.equal(result.refused, 'refused')
  assert.equal(result.value.rows[0].name, 'خدمة')
})

test('a refused pack with nothing to fall back to reports the floor honestly', async () => {
  const { client } = makeClient({
    [MANIFEST_URL]: manifest({ services: V1 }),
    [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }])
  })
  const result = await client.load('services', { accept: () => false })
  assert.equal(result.source, 'none')
  assert.equal(result.reason, 'refused')
  assert.equal(result.value, undefined)
})

test('a pack that arrives damaged in transit is refused and the previous version serves', async () => {
  const storage = mem()
  const cachesRef = fakeCaches()
  await makeClient({ [MANIFEST_URL]: manifest({ services: V1 }), [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }]) }, { storage, cachesRef }).client.load('services')
  const broken = { ok: true, status: 200, json: async () => { throw new Error('bad json') } }
  const second = makeClient({ [MANIFEST_URL]: manifest({ services: V2 }, '2026-12-06T14:00:00.000Z'), [packUrl('services', V2)]: broken }, { storage, cachesRef, now: () => 1000 + 24 * 3600e3 + 1 })
  const result = await second.client.load('services')
  assert.equal(result.source, 'previous')
  assert.equal(result.refused, 'unreadable')
})

test('a failed pack request falls back to the last good copy, not to nothing', async () => {
  const storage = mem()
  const cachesRef = fakeCaches()
  await makeClient({ [MANIFEST_URL]: manifest({ services: V1 }), [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }]) }, { storage, cachesRef }).client.load('services')
  // A new manifest names a version whose pack request fails outright (404 or offline). That is the endpoint
  // answering without the pack, not the endpoint being absent, so it is reported as unavailable and the copy
  // already on the device keeps serving.
  const second = makeClient({ [MANIFEST_URL]: manifest({ services: V2 }, '2026-12-06T14:00:00.000Z') }, { storage, cachesRef, now: () => 1000 + 24 * 3600e3 + 1 })
  const result = await second.client.load('services')
  assert.equal(result.source, 'previous')
  assert.equal(result.version, V1)
  assert.equal(result.refused, 'unavailable')
})

test('a failed manifest request keeps the stored manifest working', async () => {
  const storage = mem()
  const cachesRef = fakeCaches()
  const at = 1000
  await makeClient({ [MANIFEST_URL]: manifest({ services: V1 }), [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }]) }, { storage, cachesRef, now: () => at }).client.load('services')
  assert.equal(storage.getItem(MANIFEST_KEY) !== null, true)
  // A day later the stored manifest is stale, the network is down, and the pack must still be served.
  const later = makeClient({ [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }]) }, { storage, cachesRef, now: () => at + 24 * 3600e3 + 1 })
  assert.equal(storage.getItem(MANIFEST_KEY) !== null, true)
  const result = await later.client.load('services')
  assert.equal(result.source, 'stored')
})

test('a pack that cannot be stored is still served for this session and says so', async () => {
  const big = { ok: true, status: 200, json: async () => ({ schemaVersion: 1, class: 'services', version: V1, publishedAt: '2026-12-06T12:00:00.000Z', rows: [{ id: 'a', note: 'x'.repeat(2 * 1024 * 1024) }] }) }
  const { client } = makeClient({ [MANIFEST_URL]: manifest({ services: V1 }), [packUrl('services', V1)]: big }, { estimate: () => null })
  const result = await client.load('services')
  assert.equal(result.source, 'pack')
  assert.equal(result.stored, false)
  assert.equal(result.reason, 'quota-unknown')
  assert.equal(result.value.rows.length, 1)
})

test('a class the manifest does not publish reports not-published, not an error', async () => {
  const { client } = makeClient({ [MANIFEST_URL]: manifest({ services: V1 }) })
  const result = await client.load('transitData')
  assert.equal(result.source, 'none')
  assert.equal(result.reason, 'not-published')
})

test('no manifest at all reports no-manifest', async () => {
  const { client } = makeClient({})
  const result = await client.load('services')
  assert.equal(result.source, 'none')
  assert.equal(result.reason, 'no-manifest')
})

test('status says the floor is in use and whether the floor is older than its class TTL', async () => {
  const now = Date.parse('2026-12-10T00:00:00.000Z')
  const { client } = makeClient({}, { now: () => now, floorPublishedAt: '2026-12-01T00:00:00.000Z' })
  await client.load('services')
  const status = client.status()
  assert.equal(status.services.floorInUse, true)
  assert.equal(status.services.floorPublishedAt, '2026-12-01T00:00:00.000Z')
  assert.equal(status.services.floorOlderThanTtl, now - Date.parse('2026-12-01T00:00:00.000Z') > PACK_TTL_MS.services)
})

test('status does not claim the floor while a pack is serving', async () => {
  const { client } = makeClient({ [MANIFEST_URL]: manifest({ services: V1 }), [packUrl('services', V1)]: packBody('services', V1, [{ id: 'a' }]) })
  await client.load('services')
  const status = client.status()
  assert.equal(status.services.floorInUse, false)
  assert.equal(status.services.floorOlderThanTtl, false)
  assert.equal(status.services.source, 'pack')
  // The status entry never carries the payload, so a status read cannot keep a pack alive in memory.
  assert.equal(status.services.value, undefined)
})
