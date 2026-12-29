// A bad minute is not a closed door: the breaker must not end the pass on the first wave of 500s.
//
// 29 December 2026, run 52518265223: Go Bus refused 12 of the first 20 pairs with HTTP 500, the breaker opened at a rate
// of 0.5, and the pass stopped - so 40 of its 57 origins were never asked and 2026-12-30 came back with 458 rows over 49
// origins instead of ~996 over 103. Every one of those twelve pairs answered on the deferred round inside the same run,
// and the same URLs answered 200 with trips when asked by hand minutes later.
//
// main: «القاطع يتفتح على فشل متكرر بعد المحاولات، مش على أول ٥٠٠». So a wave that recovers keeps the pass alive, and a
// source that refuses nearly everything still trips it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchGoBus } from '../scripts/transport-fetch.mjs'

const NETWORK = [{ TripRegion_Code: 'r1', Stations: Array.from({ length: 11 }, (_, i) => ({
  Code: String(i + 1), NameA: `محطة ${i + 1}`, NameE: `Station ${i + 1}`,
  IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true,
})) }]
const TRIPS = [{ TripServKind_NameE: 'VIP', TripPrice: 120, TripDateTime: '2026-12-30T09:30:00', RemainChairs: 4 }]

function stub(tripAnswer) {
  const real = globalThis.fetch
  const asked = []
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('regions') || u.includes('Station')) return { ok: true, status: 200, json: async () => NETWORK }
    asked.push(u)
    const answer = typeof tripAnswer === 'function' ? tripAnswer(asked.length) : tripAnswer
    if (answer.status && answer.status !== 200) return { ok: false, status: answer.status, text: async () => 'oops', json: async () => ({}) }
    return { ok: true, status: 200, json: async () => answer.body }
  }
  return { asked, restore: () => { globalThis.fetch = real } }
}

const quiet = () => {
  process.env.GOBUS_BACKOFF_MS = '0,0,0'
  process.env.GOBUS_RETRY_WAITS_MIN = '0,0,0'
  process.env.TRANSPORT_PACE_MS = '0'
  delete process.env.GOBUS_BREAKER
}

test('a wave of 500s that clears does not end the pass', async () => {
  quiet()
  // 12 of the first 20 pairs refuse - the measured shape of 29 Dec - and everything after answers. With the breaker at
  // 0.5 this stopped at pair 20; at 0.8 it keeps asking and the day comes back whole.
  const s = stub((n) => (n <= 12 ? { status: 500 } : { body: TRIPS }))
  let error = null
  let out = null
  try { out = await fetchGoBus('2026-12-30', 0, null) } catch (e) { error = e }
  s.restore()
  assert.equal(error, null, `a wave that cleared is not a refusal: ${error && error.message}`)
  assert.equal(out.pairs.breaker, false, 'the breaker did not open on three in five')
  assert.ok(out.answeredOrigins.length >= 10, `every origin was reached (got ${out.answeredOrigins.length})`)
  assert.ok(s.asked.length > 60, `the pass kept asking past the 20-pair sample (asked ${s.asked.length})`)
})

// 29 Dec 2026: the core pass ran 150 minutes, the step was killed mid-write, and the gate found the day's own chunks
// half-written (`bus-1229-*.json does not parse`, 500 problems). A pass that stops on its own clock leaves a day that is
// short and says so; a killed process leaves a tree nobody can read. main: «أى step بيعدّى ٩٠ دقيقة لازم يتقسّم».
test('the pass stops itself on its own clock instead of being killed', async () => {
  quiet()
  process.env.GOBUS_PASS_BUDGET_MS = '0'
  const s = stub({ body: TRIPS })
  let error = null
  let out = null
  try { out = await fetchGoBus('2026-12-30', 0, null) } catch (e) { error = e }
  s.restore()
  delete process.env.GOBUS_PASS_BUDGET_MS
  assert.equal(error, null, 'running out of time is not a refusal and not a failure to report')
  assert.equal(out.pairs.stoppedByClock, true, 'and it says which of the two stopped it')
  // The probe runs first and it is cheap by design (20 pairs over 20 origins): what the budget stops is the pass, so
  // nothing beyond the probe's sample may be asked.
  assert.ok(s.asked.length <= 20, `the pass spent no pairs past the probe (asked ${s.asked.length})`)
})

test('a source that refuses nearly everything still trips the breaker', async () => {
  quiet()
  const s = stub({ status: 500 })
  let error = null
  try { await fetchGoBus('2026-12-30', 0, null) } catch (e) { error = e }
  s.restore()
  assert.ok(error, 'a closed source is still a refusal, not a silent short day')
  assert.match(String(error.message), /مرفوض/, 'and it says so by name')
})
