// 28 Dec 2026, twice: Go Bus refused 57 of the first 113 pairs, the breaker threw, and the read ended there. The day
// was never read - and the same pair, asked by hand ten minutes later, answered HTTP 200 in 0.82 s.
//
// main's ruling the same evening: «الرفض يتعاد مش يوقف … الأزواج المرفوضة تتأجل وتتعاد بتباعد (٥/١٥/٣٠) جوه نفس الرن،
// والرن يكمل بالباقي. رن بيموت على شباك بيضيّع اليوم كله.»
//
// What this holds: a refusal stops the pass and not the read, the deferred pairs are asked again inside the same run,
// what answers on a later round is kept, and what still refuses is reported as a refusal (never as our failure).
import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchGoBus } from '../scripts/transport-fetch.mjs'

// Eleven stations, so 110 pairs: every pair refuses, which is the shape of 28 Dec. The breaker's sample is 20 since
// 28 Dec 2026 (main: «القاطع ياخد عيّنة ٢٠ زوج بدل ١٠٠»), so the pass stops sooner and the retry rounds are what carry
// the run past it - which is exactly what these two cases hold.
const NETWORK = [{ TripRegion_Code: 'r1', Stations: Array.from({ length: 11 }, (_, i) => ({
  Code: String(i + 1), NameA: `محطة ${i + 1}`, NameE: `Station ${i + 1}`,
  IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true,
})) }]
const TRIPS = [{ TripServKind_NameE: 'VIP', TripPrice: 120, TripDateTime: '2026-12-29T09:30:00', RemainChairs: 4 }]

function stub(tripAnswer) {
  const real = globalThis.fetch
  const asked = []
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('regions') || u.includes('Station')) return { ok: true, status: 200, json: async () => NETWORK }
    asked.push(u)
    const answer = typeof tripAnswer === 'function' ? tripAnswer(asked.length) : tripAnswer
    if (answer.status && answer.status !== 200) return { ok: false, status: answer.status, json: async () => ({}) }
    return { ok: true, status: 200, json: async () => answer.body }
  }
  return { asked, restore: () => { globalThis.fetch = real } }
}

test('a refused window retries inside the same run instead of ending it', async () => {
  process.env.GOBUS_RETRY_WAITS_MIN = '0,0,0'
  process.env.TRANSPORT_PACE_MS = '0'
  const s = stub({ status: 429 })
  let error = null
  try { await fetchGoBus('2026-12-29', 0, null) } catch (e) { error = e }
  s.restore()
  assert.ok(error, 'a read where every pair refuses still reports a refusal')
  assert.match(String(error.message), /بعد إعادة المحاولة/, 'and says the retries were spent')
  assert.ok(s.asked.length > 100, `the deferred pairs were asked again (asked ${s.asked.length}); a pass that stops at the 20-pair sample is not a retry`)
})

test('a window that opens on a later round is taken, and the read is not a refusal', async () => {
  process.env.GOBUS_RETRY_WAITS_MIN = '0,0,0'
  process.env.TRANSPORT_PACE_MS = '0'
  // The first pass refuses; from the retry rounds on, every pair answers.
  // The window opens after the breaker has already tripped (sample 20): 40 asks in, every pair answers.
  const s = stub((n) => (n <= 40 ? { status: 429 } : { body: TRIPS }))
  let error = null
  try { await fetchGoBus('2026-12-29', 0, null) } catch (e) { error = e }
  s.restore()
  assert.equal(error, null, `a window that opened should finish the read, not report one: ${error && error.message}`)
  assert.ok(s.asked.length > 40, 'and it did ask again')
})
