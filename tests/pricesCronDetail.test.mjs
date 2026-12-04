import test from 'node:test'
import assert from 'node:assert/strict'
import { refreshSharedGold, GOLD_REFRESH_MS } from '../server/_localGold.js'

const now = Date.parse('2026-12-04T08:05:00Z')
const payload = { schemaVersion: 1, generatedAt: new Date(now).toISOString(), assets: [{ slug: 'gold-21k', category: 'metals', kind: 'metal', market: 'competitive', unit: 'EGP/g', observedAt: new Date(now).toISOString(), freshness: { state: 'fresh', stale: false }, sellers: [{ seller: 'iSagha', buy: 100, sell: 105 }] }] }
const storage = (upstream) => { let row = null; return { read: async () => row, reserve: async (expected, fields) => { if (expected !== row) return null; row = { state: { ...row?.state, ...fields }, version: 1 }; return 1 }, finish: async (v, fields) => { row.state = { ...row.state, ...fields }; return true }, upstream } }

test('a failed gold refresh carries a short detail instead of a silent null snapshot', async () => {
  const r = await refreshSharedGold({ ...storage(async () => ({ ok: false, status: 503, body: null })), now })
  assert.equal(r.snapshot, null)
  assert.equal(r.stale, true)
  assert.equal(r.detail, 'unavailable')
  assert.ok(r.detail.length <= 40)
})

test('a storage failure after a good upstream read is reported as detail storage', async () => {
  let row = null
  const deps = { now, read: async () => row, reserve: async (expected, fields) => { row = { state: { ...row?.state, ...fields }, version: 1 }; return 1 }, finish: async () => false, upstream: async () => ({ ok: true, body: payload }) }
  const r = await refreshSharedGold(deps)
  assert.equal(r.snapshot, null)
  assert.equal(r.detail, 'storage')
})

test('an empty snapshot on the very first run is not an error, it is an empty state', async () => {
  const r = await refreshSharedGold({ ...storage(async () => ({ ok: true, body: payload })), now })
  assert.ok(r.snapshot, 'first run with no stored document still produces a snapshot')
  assert.equal(r.detail, undefined)
})

test('a read failure propagates so the cron reports reason error rather than a bare null', async () => {
  await assert.rejects(() => refreshSharedGold({ now, read: async () => { throw Error('storage') }, reserve: async () => 1, finish: async () => true, upstream: async () => ({ ok: true, body: payload }) }), /storage/)
})

test('the gold slot gate still answers from cache without touching the provider', async () => {
  const s = storage(async () => ({ ok: true, body: payload }))
  const first = await refreshSharedGold({ ...s, now })
  assert.ok(first.snapshot)
  const second = await refreshSharedGold({ ...s, now: now + 1000 })
  assert.ok(second.snapshot)
  assert.equal(second.stale, false)
  assert.equal(second.lastSuccessMs, now)
  assert.ok(now + GOLD_REFRESH_MS > now)
})
