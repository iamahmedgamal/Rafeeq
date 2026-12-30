// Ask the gap, not the network.
//
// 29 Dec 2026: 2026-12-29 was short by 42 origins, and the gate named them. Walking Go Bus's 3,192 pairs to find them
// again costs sixty to ninety minutes inside a 180-minute job; asking the forty-two costs a handful of pairs. So the
// repair pass reads exactly the origins the day is missing, with the breaker off, and reports its own count under a
// name of its own instead of overwriting the operator's core.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const fetcher = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
const daily = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')

test('a gap pass is a third kind of limited read, not a core read with a flag', () => {
  assert.match(fetcher, /READ_KIND_RAW === "tail" \? "tail" : READ_KIND_RAW === "gap" \? "gap" : "core"/)
  assert.match(fetcher, /networkGap: counts, networkGapNames: names/, 'a gap pass must not overwrite the core count')
})

test('the breaker is off for the gap pass and on for everything else', () => {
  assert.match(fetcher, /process\.env\.GOBUS_BREAKER !== "off" && pairsAsked >= GOBUS_BREAKER_SAMPLE/)
  assert.match(daily, /GOBUS_BREAKER: \$\{\{ \(inputs\.read \|\| 'core'\) == 'gap' && 'on' \|\| 'off' \}\}/)
})

test('the step asks the plan, and says so when nothing is missing anywhere', () => {
  // The single-day difference became a plan over every index the run can see (main's and the checkpoint's), because a
  // published day can be the short one: 2026-12-27 went out with 67 of 90 origins. See transportGapPlan20261229.
  assert.match(daily, /planGap\(\{ days:/)
  assert.match(daily, /no origin is missing for any day this run can see/)
  assert.match(daily, /--read-kind gap/)
})

test('the gap step runs after the bus read it repairs', () => {
  const read = daily.indexOf('name: Read the buses for tomorrow')
  const gap = daily.indexOf('name: Read the origins the day is missing')
  const gate = daily.indexOf('name: Check the snapshot before anything is published')
  assert.ok(read > -1 && gap > read && gate > gap, 'order: read, then the gap, then the gate')
})
