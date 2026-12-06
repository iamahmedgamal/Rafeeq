import test from 'node:test'
import assert from 'node:assert/strict'
import { LIVE_CONTROL_TTL_MS, LIVE_CONTROL_KEY, readStoredLiveControl, writeStoredLiveControl, liveControlFresh, createLiveControlClient } from '../src/utils/liveControlClient.js'

const mem = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }
const value = { schemaVersion: 1, cards: [{ id: 'services', state: 'hidden' }] }
const validate = raw => (raw && raw.schemaVersion === 1 && Array.isArray(raw.cards) ? raw : null)
const ok = body => ({ ok: true, status: 200, json: async () => body })
const notFound = { ok: false, status: 404, json: async () => ({ error: 'Not found' }) }
const client = (opts = {}) => {
  const storage = opts.storage || mem()
  const calls = []
  const fetch = opts.fetch || (async url => { calls.push(String(url)); return ok(value) })
  const c = createLiveControlClient({ fetch, storage, now: opts.now || (() => 1000), validate, url: () => '/api/account?action=live_control', ...opts.extra })
  return { c, storage, calls }
}

test('the window is fifteen minutes', () => {
  assert.equal(LIVE_CONTROL_TTL_MS, 15 * 60 * 1000)
})

test('a fresh stored switch costs no request', async () => {
  const storage = mem()
  writeStoredLiveControl(storage, value, 1000)
  const { c, calls } = client({ storage, now: () => 1000 + LIVE_CONTROL_TTL_MS - 1 })
  const result = await c.refresh()
  assert.equal(result.ok, true)
  assert.equal(result.fromCache, true)
  assert.deepEqual(result.value, value)
  assert.equal(calls.length, 0)
})

test('a stale switch is re-read, validated and stored', async () => {
  const storage = mem()
  writeStoredLiveControl(storage, { schemaVersion: 1, cards: [] }, 1000)
  const { c, calls } = client({ storage, now: () => 1000 + LIVE_CONTROL_TTL_MS })
  const result = await c.refresh()
  assert.equal(result.ok, true)
  assert.equal(result.fromCache, false)
  assert.deepEqual(result.value.cards, value.cards)
  assert.equal(calls.length, 1)
  const stored = readStoredLiveControl(storage)
  assert.equal(stored.at, 1000 + LIVE_CONTROL_TTL_MS)
  assert.deepEqual(stored.value.cards, value.cards)
})

test('a missing endpoint is reported once and is not asked again', async () => {
  const { c, calls } = client({ fetch: async url => { calls.push(String(url)); return notFound } })
  const first = await c.refresh()
  assert.equal(first.ok, false)
  assert.equal(first.reason, 'unavailable')
  const second = await c.refresh()
  assert.equal(second.reason, 'unavailable')
  assert.equal(calls.length, 1)
  assert.equal(c.isUnavailable(), true)
})

test('a damaged payload never replaces the last good switch', async () => {
  const storage = mem()
  writeStoredLiveControl(storage, value, 1000)
  const { c } = client({ storage, now: () => 1000 + LIVE_CONTROL_TTL_MS, fetch: async () => ok({ schemaVersion: 9 }) })
  const result = await c.refresh()
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'invalid')
  assert.deepEqual(result.value, value)
  assert.deepEqual(readStoredLiveControl(storage).value, value)
})

test('a network failure keeps the last good switch and does not poison the next check', async () => {
  const storage = mem()
  writeStoredLiveControl(storage, value, 1000)
  let fail = true
  const { c } = client({ storage, now: () => 1000 + LIVE_CONTROL_TTL_MS, fetch: async () => { if (fail) throw new Error('offline'); return ok({ schemaVersion: 1, cards: [] }) } })
  const first = await c.refresh()
  assert.equal(first.reason, 'network')
  assert.deepEqual(first.value, value)
  fail = false
  const second = await c.refresh()
  assert.equal(second.ok, true)
  assert.deepEqual(second.value.cards, [])
})

test('an http error is a failure to read, not a withdrawn section', async () => {
  const { c } = client({ fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }) })
  const result = await c.refresh()
  assert.equal(result.reason, 'http')
  assert.equal(c.isUnavailable(), false)
})

test('force ignores the window', async () => {
  const storage = mem()
  writeStoredLiveControl(storage, value, 1000)
  const { c, calls } = client({ storage, now: () => 1000 })
  const result = await c.refresh({ force: true })
  assert.equal(result.fromCache, false)
  assert.equal(calls.length, 1)
})

test('concurrent checks share one request', async () => {
  let calls = 0
  const { c } = client({ fetch: async () => { calls++; await new Promise(r => setTimeout(r, 5)); return ok(value) } })
  const results = await Promise.all([c.refresh(), c.refresh(), c.refresh()])
  assert.equal(calls, 1)
  assert.equal(results.every(r => r.ok), true)
})

test('freshness math: exactly the window is stale, and a clock that jumped back is not trusted', () => {
  assert.equal(liveControlFresh(1000, 1000 + LIVE_CONTROL_TTL_MS - 1), true)
  assert.equal(liveControlFresh(1000, 1000 + LIVE_CONTROL_TTL_MS), false)
  assert.equal(liveControlFresh(1000, 1000 - 120000), false)
  assert.equal(liveControlFresh(0, 1000), false)
  assert.equal(liveControlFresh(NaN, 1000), false)
})

test('a junk stored value is ignored rather than used', () => {
  const storage = mem()
  storage.setItem(LIVE_CONTROL_KEY, '{not json')
  assert.equal(readStoredLiveControl(storage), null)
  storage.setItem(LIVE_CONTROL_KEY, JSON.stringify({ at: 1000 }))
  assert.equal(readStoredLiveControl(storage), null)
  storage.setItem(LIVE_CONTROL_KEY, JSON.stringify({ at: 'x', value: {} }))
  assert.equal(readStoredLiveControl(storage), null)
})

test('the stored value is written under the key the hook reads on start', async () => {
  const storage = mem()
  const { c } = client({ storage, extra: { storageKey: 'rfq_config_liveControl' } })
  await c.refresh()
  assert.equal(storage.m.has('rfq_config_liveControl'), true)
})
