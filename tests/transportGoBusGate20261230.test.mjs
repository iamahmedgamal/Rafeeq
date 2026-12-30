// Go Bus answers about fourteen requests a minute and then HTTP 500 to everything for a minute (measured 30 Dec 2026).
// These tests run the real pass against a stub that behaves exactly like that, with the minute shrunk.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fetchGoBus } from '../scripts/transport-fetch.mjs'
import { createGate, knownGoBusPairs, planGoBusPairs } from '../scripts/gobusPlan.mjs'

const N = 12
const NETWORK = [{ TripRegion_Code: 'r1', Stations: Array.from({ length: N }, (_, i) => ({
  Code: String(9001 + i), NameA: `محطة ${i + 1}`, NameE: `Station ${i + 1}`,
  IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true
})) }]
const TRIPS = [{ TripServKind_NameE: 'VIP', TripPrice: 120, TripDateTime: '2026-12-31T09:30:00', RemainChairs: 4 }]
const known = new Set()
for (let i = 0; i < N; i++) for (let k = 1; k <= 3; k++) known.add(`${9001 + i}-${9001 + ((i + k) % N)}`)

/** The site: `burst` requests per window, then 500 to everything for `closed` ms from the moment it closed. */
function site ({ burst, windowMs, closed, dead = null }) {
  const real = globalThis.fetch
  let sent = []; let closedUntil = 0
  const log = []
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('regions')) return { ok: true, status: 200, json: async () => NETWORK }
    const now = Date.now()
    const pair = /from=(\d+)&to=(\d+)/.exec(u).slice(1).join('-')
    sent = sent.filter(t => now - t < windowMs)
    let ok = now >= closedUntil
    if (ok && sent.length >= burst) { closedUntil = now + closed; sent = []; ok = false }
    if (ok) sent.push(now)
    if (dead && dead === pair) ok = false
    log.push({ pair, ok })
    return ok ? { ok: true, status: 200, json: async () => (known.has(pair) ? TRIPS : []) } : { ok: false, status: 500, text: async () => '<html>', json: async () => ({}) }
  }
  return { log, restore: () => { globalThis.fetch = real } }
}
const env = () => {
  process.env.TRANSPORT_PACE_MS = '0'; process.env.GOBUS_BACKOFF_MS = '1,1,1'; process.env.GOBUS_RETRY_WAITS_MIN = '0,0,0'
  delete process.env.GOBUS_BREAKER
}

test('under the limit nothing is refused, and every known pair is read', async () => {
  env()
  const s = site({ burst: 14, windowMs: 60, closed: 60 })
  try {
    const out = await fetchGoBus('2026-12-31', 0, null, [], 'core', { known, gate: createGate({ perWindow: 12, windowMs: 70, pauseMs: 65 }) })
    assert.equal(s.log.filter(x => !x.ok).length, 0)
    assert.equal(out.rows.length, known.size)
    assert.equal(out.answeredOrigins.length, N)
    assert.equal(out.partial, false)
  } finally { s.restore() }
})

test('when the site closes anyway, the read waits it out and loses no pair', async () => {
  env()
  const s = site({ burst: 5, windowMs: 60, closed: 60 })
  try {
    const out = await fetchGoBus('2026-12-31', 0, null, [], 'core', { known, gate: createGate({ perWindow: 12, windowMs: 70, pauseMs: 65 }) })
    assert.ok(out.gate.sitePauses > 0, 'the stub did close')
    assert.equal(out.rows.length, known.size, 'and nothing known was lost to it')
    assert.equal(out.pairs.refused, 0)
  } finally { s.restore() }
})

test('a pair that is really dead is named, and its station keeps its earlier rows', async () => {
  env()
  const s = site({ burst: 1000, windowMs: 60, closed: 60, dead: '9001-9002' })
  let error = null
  try { await fetchGoBus('2026-12-31', 0, null, [], 'core', { known, gate: createGate({ perWindow: 500, windowMs: 70, pauseMs: 5 }) }) } catch (e) { error = e } finally { s.restore() }
  assert.match(String(error?.message), /محطة 1→محطة 2/)
  assert.ok(!error.answeredOrigins.includes('محطة 1'), 'the station is not answered while one of its pairs is owed')
  assert.equal(error.answeredOrigins.length, N - 1)
})

test('the clock ending the known pairs leaves the source unfinished; ending the exploring does not', async () => {
  env()
  process.env.GOBUS_PASS_BUDGET_MS = '0'
  let s = site({ burst: 1000, windowMs: 60, closed: 60 })
  const gate = () => createGate({ perWindow: 500, windowMs: 70, pauseMs: 5 })
  try {
    const out = await fetchGoBus('2026-12-31', 0, null, [], 'core', { known, gate: gate() })
    assert.equal(out.partial, true)
    assert.deepEqual(out.answeredOrigins, [])
  } finally { s.restore(); delete process.env.GOBUS_PASS_BUDGET_MS }
  process.env.GOBUS_EXPLORE_BUDGET_MS = '0'
  s = site({ burst: 1000, windowMs: 60, closed: 60 })
  try {
    const out = await fetchGoBus('2026-12-31', 0, null, [], 'core', { known, gate: gate() })
    assert.equal(out.partial, false)
    assert.equal(out.gate.explored, 0)
    assert.equal(out.rows.length, known.size)
  } finally { s.restore(); delete process.env.GOBUS_EXPLORE_BUDGET_MS }
})

test('two weeks of slices ask every pair once', () => {
  const stations = NETWORK[0].Stations.map(x => ({ id: x.Code, nameAr: x.NameA }))
  const seen = new Map()
  for (let d = 0; d < 14; d++) {
    const date = new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)
    const plan = planGoBusPairs({ fromStations: stations, toStations: stations, known, date })
    assert.ok(plan.slice(0, known.size).every(p => !p.explore), 'known pairs come first')
    for (const p of plan.filter(p => p.explore)) seen.set(`${p.a.id}-${p.b.id}`, (seen.get(`${p.a.id}-${p.b.id}`) || 0) + 1)
  }
  assert.equal(seen.size, N * (N - 1) - known.size)
  assert.ok([...seen.values()].every(n => n === 1))
})

test('a pair found by exploring is known the next day, from the day files alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gobus-'))
  writeFileSync(join(dir, 'bus-1231-go-bus-01.json'), JSON.stringify([{ id: 'gobus-77777-88888-2026-12-31-VIP' }]))
  const all = knownGoBusPairs({ busDir: dir })
  assert.ok(all.has('77777-88888'))
  assert.ok(all.size > 500, 'and the committed list is there')
})

test('the gate is on for the program and off when it is only imported', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /GOBUS_PER_MINUTE \?\? \(RUNNING \? GOBUS_PER_MINUTE : 0\)/)
})
