// A station pair that does not answer is not a pair with no trips.
//
// 25 Dec 2026: the run for 2026-12-26 published 18 Go Bus origins where the day before had 41, and the step exited 0.
// The source had trips for those pairs the whole time (26 on مدينه نصر → الغردقة, 8 on الجيزة → الغردقة, read directly).
// getJson returns {ok:false} on a refusal or a timeout, and the reader passed that straight into the trip extractor,
// which answers [] for a null body - so a failed request became "no trips", silently, 26 times.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchGoBus } from '../scripts/transport-fetch.mjs'

const NETWORK = [{ TripRegion_Code: 'r1', Stations: [
  { Code: '1', NameA: 'محطة ألف', NameE: 'Alpha', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
  { Code: '2', NameA: 'محطة باء', NameE: 'Beta', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
] }]

const TRIPS = [{ TripServKind_NameE: 'VIP', TripPrice: 120, TripDateTime: '2026-12-26T09:30:00', RemainChairs: 4 }]

function stub(routes) {
  const real = globalThis.fetch
  const seen = []
  globalThis.fetch = async (url) => {
    seen.push(String(url))
    const hit = routes.find(([part]) => String(url).includes(part))
    if (!hit) return { ok: true, status: 200, json: async () => NETWORK }
    const answer = hit[1]
    if (answer.status && answer.status !== 200) return { ok: false, status: answer.status, json: async () => ({}) }
    return { ok: true, status: 200, json: async () => answer.body }
  }
  return { seen, restore: () => { globalThis.fetch = real } }
}

test('a pair that never answers fails the read and is named', async () => {
  const s = stub([['from=1&to=2', { status: 503 }], ['from=2&to=1', { body: TRIPS }]])
  let error = null
  try {
    await fetchGoBus('2026-12-26', 0, null)
  } catch (e) { error = e }
  s.restore()
  assert.ok(error, 'the read resolved as if the day were complete')
  assert.match(String(error.message), /محطة ألف→محطة باء/, 'the failing pair is not named in the error')
  assert.match(String(error.message), /HTTP 503/)
  // It was asked six times before it was declared unanswered, and that number is the retry policy, not a leftover:
  // 27 Dec 2026 (Ahmed, through main) «retry بـbackoff على ٥٠٠ (٢ ثانية → ٤ → ٨، ٣ محاولات للزوج)» - three attempts
  // inside the pair's own ask, and the pair that is still unanswered is asked once more in the pass after the loop,
  // which is three more. The rule the assert protects is that a silent skip never happens; the old 2 was the old
  // policy (one retry, no backoff inside the ask).
  assert.equal(s.seen.filter(u => u.includes('from=1&to=2')).length, 6)
})

test('a pair that answers on the retry is not a failure', async () => {
  let calls = 0
  const real = globalThis.fetch
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('regionsWithStations')) return { ok: true, status: 200, json: async () => NETWORK }
    if (u.includes('from=1&to=2')) {
      calls += 1
      if (calls === 1) return { ok: false, status: 502, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => TRIPS }
    }
    return { ok: true, status: 200, json: async () => TRIPS }
  }
  const out = await fetchGoBus('2026-12-26', 0, null)
  globalThis.fetch = real
  assert.ok(out.rows.length > 0, 'the retried pair produced no rows')
  assert.equal(calls, 2)
})

test('the run fails, not just the source: an unanswered pair sets the exit code', () => {
  // The source-level throw is caught in main(); what makes the job red is the accumulator there. Read the source so a
  // later edit cannot quietly drop the exit code again.
  const src = readSrc()
  assert.match(src, /const unanswered = \[\]/)
  assert.match(src, /if \(err instanceof Unanswered\) unanswered\.push/)
  assert.match(src, /if \(unanswered\.length\) \{\s*\n\s*for \(const u of unanswered\) console\.error\(`::error::/)
  assert.match(src, /process\.exitCode = 1\n  \}/)
})

import { readFileSync } from 'node:fs'
function readSrc() { return readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8') }
