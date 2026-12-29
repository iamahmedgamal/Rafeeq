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
  assert.match(daily, /GOBUS_BREAKER=off node scripts\/refresh-transport-prices\.mjs/)
})

test('the step asks the difference between the day and its set, and says so when there is none', () => {
  assert.match(daily, /const gap = core\.filter\(\(name\) => !present\.has\(name\)\)/)
  assert.match(daily, /no origin is missing for \$TRAVEL/)
  assert.match(daily, /--read-kind gap/)
})

test('the gap step runs after the bus read it repairs', () => {
  const read = daily.indexOf('name: Read the buses for tomorrow')
  const gap = daily.indexOf('name: Read the origins the day is missing')
  const gate = daily.indexOf('name: Check the snapshot before anything is published')
  assert.ok(read > -1 && gap > read && gate > gap, 'order: read, then the gap, then the gate')
})
