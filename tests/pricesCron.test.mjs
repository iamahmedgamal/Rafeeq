import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import handler from '../api/ip.js'
import { refreshSharedFx } from '../server/_exchangeRates.js'
import { refreshSharedGold, GOLD_REFRESH_MS } from '../server/_localGold.js'
import { validLocalGold } from '../src/utils/localGoldPreparation.js'

const now = Date.UTC(2026, 11, 3, 8, 0, 0)
const observed = new Date(now - 1800000).toISOString()
const genehFixture = () => ['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD'].map(currency => ({ currency, unit: 1, cbe: { buy: 50, sell: 51, updated_at: observed }, banks: [] }))
const goldPayload = { schemaVersion: 1, generatedAt: new Date(now).toISOString(), assets: [{ slug: 'gold-21k', category: 'metals', kind: 'metal', market: 'competitive', unit: 'EGP/g', observedAt: new Date(now).toISOString(), freshness: { state: 'fresh', stale: false }, sellers: [{ seller: 'iSagha', buy: 100, sell: 105 }] }] }

const res = () => { const r = { statusCode: 200, body: null, headers: {} }; r.setHeader = (k, v) => { r.headers[k.toLowerCase()] = v }; r.status = c => { r.statusCode = c; return r }; r.json = b => { r.body = b; return r }; r.end = () => r; return r }

test('fx refresh records lastSuccessMs and exposes providerUpdatedAt and fetchedAt', async () => {
  let row = null
  const result = await refreshSharedFx({ now, read: async () => row, reserve: async (_, state) => { row = { state, version: '1' }; return '1' }, finish: async (_, fields) => { Object.assign(row.state, fields); return true }, upstream: async () => ({ ok: true, status: 200, body: genehFixture() }) })
  assert.equal(result.stale, false)
  assert.equal(result.providerUpdatedAt, result.snapshot.updatedAt)
  assert.equal(result.fetchedAt, result.snapshot.fetchedAt)
  assert.equal(result.fetchedAt, new Date(now).toISOString())
  assert.equal(row.state.lastSuccessMs, now)
})

test('fx cached and error responses still carry provider time and last fetch time', async () => {
  const snapshot = { source: 'geneh.app', sourceUrl: 'https://geneh.app', attribution: 'جنيه', rateType: 'cbe-sell', base: 'EGP', precision: 'full', providerDelayMs: 3600000, rates: Object.fromEntries(['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD'].map(c => [c, 51])), effectiveAt: Object.fromEntries(['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD'].map(c => [c, observed])), updatedAt: observed, fetchedAt: observed }
  const row = { state: { snapshot, month: new Date(now).toISOString().slice(0, 7), attempts: 1, lastAttemptMs: now - 1000, retryAtMs: now + 3600000 }, version: '1' }
  let calls = 0
  const result = await refreshSharedFx({ now, read: async () => row, reserve: async () => '1', finish: async () => true, upstream: async () => { calls++; return { ok: true, status: 200, body: genehFixture() } } })
  assert.equal(calls, 0) // inside the hourly slot: no upstream call
  assert.equal(result.providerUpdatedAt, observed)
  assert.equal(result.fetchedAt, observed)
})

test('gold refresh exposes lastSuccessMs on success, waiting and failure paths', async () => {
  let row = null
  const deps = { now, read: async () => row, reserve: async (_, fields) => { row = { state: { ...row?.state, ...fields }, version: 1 }; return 1 }, finish: async (_, fields) => { row.state = { ...row.state, ...fields }; return true }, upstream: async () => ({ ok: true, status: 200, body: goldPayload }) }
  const first = await refreshSharedGold(deps)
  assert.equal(first.lastSuccessMs, now)
  assert.ok(validLocalGold(first.snapshot, now))
  const waiting = await refreshSharedGold({ ...deps, now: now + 60000 })
  assert.equal(waiting.lastSuccessMs, now) // carried from state, not the new attempt
  const failing = await refreshSharedGold({ ...deps, now: now + GOLD_REFRESH_MS + 1, upstream: async () => { throw Error('offline') } })
  assert.equal(failing.lastSuccessMs, now) // still the last SUCCESS, not the failed attempt
})

test('cron branch rejects without secret, wrong method and wrong token before any refresh', async () => {
  delete process.env.CRON_SECRET
  let out = res()
  await handler({ method: 'POST', headers: {}, query: { action: 'refresh_prices_cron' } }, out)
  assert.equal(out.statusCode, 401) // no secret configured: closed
  process.env.CRON_SECRET = 'test-secret'
  try {
    out = res()
    await handler({ method: 'GET', headers: { authorization: 'Bearer test-secret' }, query: { action: 'refresh_prices_cron' } }, out)
    assert.equal(out.statusCode, 401) // wrong method
    out = res()
    await handler({ method: 'POST', headers: { authorization: 'Bearer wrong' }, query: { action: 'refresh_prices_cron' } }, out)
    assert.equal(out.statusCode, 401) // wrong token
    out = res()
    await handler({ method: 'POST', headers: {}, query: { action: 'refresh_prices_cron' } }, out)
    assert.equal(out.statusCode, 401) // missing header
    assert.equal(out.body.error, 'auth')
  } finally { delete process.env.CRON_SECRET }
})

test('cron branch wiring: POST + Bearer secret, both refreshers, no-store', () => {
  const src = fs.readFileSync(new URL('../api/ip.js', import.meta.url), 'utf8')
  assert.match(src, /req\.query\?\.action === 'refresh_prices_cron'/)
  // 24 Dec 2026: the plain comparison this line used to require is the defect the review named (item 3), so the
  // assertion now requires the constant-time helper instead. The rule it guards is unchanged: POST only, and a
  // bearer secret that must match exactly.
  assert.match(src, /req\.method !== 'POST' \|\| !secretMatches\(req\.headers\['authorization'\], secret\)/)
  assert.doesNotMatch(src, /req\.headers\['authorization'\] !==/)
  assert.match(src, /Promise\.allSettled\(\[refreshFxFromCron\(\), getSharedGold\(\)\]\)/)
  assert.match(src, /process\.env\.CRON_SECRET/)
  assert.match(src, /res\.status\(401\)\.json\(\{ error: 'auth' \}\)/)
})
