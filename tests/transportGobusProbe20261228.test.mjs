// 28 Dec 2026: Go Bus answered the whole 3,192-pair network in 28 minutes with 200s that carried almost no trips - 142
// rows over 2 of its 57 origins - and the run's own summary said only `refused: false`, so the day looked like a
// slowdown in our code. It was not: the operator had published nothing for that date yet. Main asked for three things
// the same evening: a probe that decides in seconds, the counts in the summary, and a shorter breaker sample.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gobusProbeVerdict } from '../scripts/transport-fetch.mjs'

const SOURCE = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')

test('a probe with no trips anywhere stops the read and says the operator published nothing', () => {
  const verdict = gobusProbeVerdict({ probePairs: 20, answered: 20, refused: 0, trips: 0 })
  assert.equal(verdict.stop, true)
  assert.match(verdict.absent.why, /published no trips/)
  assert.deepEqual(verdict.absent.evidence, { probePairs: 20, answered: 20, refused: 0, trips: 0 })
})

test('one trip anywhere is enough to read the network: a thin day is still a day', () => {
  assert.equal(gobusProbeVerdict({ probePairs: 20, answered: 20, refused: 0, trips: 1 }).stop, false)
})

test('a probe where every pair was refused does not stop: a closed door is a refusal, not an empty day', () => {
  // The distinction the day is judged on: "the operator has nothing for this date" is a fact about the source, and it
  // is recorded as one. "The operator refused every request" is a refusal, and it must reach the caller as one
  // (main, 28 Dec 2026: «الرفض من المصدر مايستهلكش محاولة» - it is charged differently).
  assert.equal(gobusProbeVerdict({ probePairs: 20, answered: 0, refused: 20, trips: 0 }).stop, false)
  assert.equal(gobusProbeVerdict({ probePairs: 20, answered: 1, refused: 19, trips: 0 }).stop, true)
})

test('no probe pairs means no verdict: the read runs as it always did', () => {
  assert.equal(gobusProbeVerdict({ probePairs: 0 }).stop, false)
  assert.equal(gobusProbeVerdict().stop, false)
})

test('the run summary carries what the pass did, so a closed source cannot print `refused: false` alone', () => {
  // The summary gained `byStatus` and `refusals` on 29 Dec 2026: a refusal count with no reason cannot tell pace from
  // headers from a captcha, and main asked for the reason by the second.
  assert.match(SOURCE, /pairs: \{ asked: pairsAsked, refused: refusedSoFar, breaker: breakerTripped, probe: false, byStatus, refusals: refusalSamples, stoppedByClock \}/)
  assert.match(SOURCE, /const pairs = out\.pairs \? \{ pairs: out\.pairs \} : \{\}/)
  assert.match(SOURCE, /const GOBUS_BREAKER_SAMPLE = 20;/)
})

test('a small network is not probed: the pass is cheaper than deciding whether to run it', () => {
  assert.match(SOURCE, /const GOBUS_PROBE_MIN_ORIGINS = 10;/)
  assert.match(SOURCE, /if \(fromStations\.length >= GOBUS_PROBE_MIN_ORIGINS\) \{/)
})
