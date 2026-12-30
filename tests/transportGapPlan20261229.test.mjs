// The oldest gap goes first, twenty origins a run, and a published day can be the one that is short.
//
// 29 Dec 2026: 2026-12-27 was published with 615 rows over 67 of 90 origins and nobody noticed, 2026-12-29 with nothing,
// 2026-12-30 read to 48 of 90. Ten origins a run is seven runs and seven hours; twenty with four seconds between pairs
// is four runs and still quiet on the source.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planGap, missingOrigins, GAP_PER_RUN } from '../scripts/gap-plan.mjs'

const baseline = ['a', 'b', 'c', 'd', 'e']
const set = (...have) => ({ origins: have.map((origin) => ({ origin })) })

test('the oldest day with a missing origin is the one repaired', () => {
  const plan = planGap({
    days: [
      { day: '2026-12-30', set: set('a') },
      { day: '2026-12-27', set: set('a', 'b') },
      { day: '2026-12-28', set: set('a', 'b', 'c', 'd', 'e') },
    ],
    baseline,
  })
  assert.equal(plan.day, '2026-12-27')
  assert.deepEqual(plan.origins, ['c', 'd', 'e'])
  assert.equal(plan.missingCount, 3)
})

test('a day with nothing missing is skipped, not repaired', () => {
  const plan = planGap({ days: [{ day: '2026-12-28', set: set('a', 'b', 'c', 'd', 'e') }, { day: '2026-12-30', set: set('a') }], baseline })
  assert.equal(plan.day, '2026-12-30')
})

test('a run asks at most its share and leaves the rest by name', () => {
  const plan = planGap({ days: [{ day: '2026-12-30', set: set() }], baseline, perRun: 2 })
  assert.deepEqual(plan.origins, ['a', 'b'])
  assert.equal(plan.remaining, 3)
  assert.equal(GAP_PER_RUN, 20, 'twenty a run, not ten')
})

test('nothing missing anywhere is an empty plan', () => {
  assert.deepEqual(planGap({ days: [{ day: '2026-12-28', set: set('a', 'b', 'c', 'd', 'e') }], baseline }), { day: '', origins: [], missingCount: 0, remaining: 0 })
})

test('a set that carries originAr instead of origin is read the same way', () => {
  assert.deepEqual(missingOrigins({ origins: [{ originAr: 'a' }, { originAr: 'b' }] }, baseline), ['c', 'd', 'e'])
})

test('a gap read of a past day is allowed, and only a gap read', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /const PAST_DAY_GAP_REPAIR = String\(args\.readKind \|\| ""\)\.trim\(\) === "gap"/)
  assert.match(src, /if \(RUNNING && !PAST_DAY_GAP_REPAIR && args\.date < /)
})

test('the workflow asks the plan, twenty at a time, four seconds apart', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const step = yml.slice(yml.indexOf('name: Read the origins the day is missing'), yml.indexOf('name: Merge the train set'))
  assert.match(step, /planGap\(/)
  assert.match(step, /GAP_MAX_ORIGINS: \$\{\{ \(inputs\.read \|\| 'core'\) == 'gap' && '60' \|\| '20' \}\}/)
  assert.match(step, /GAP_PACE_MS: '4000'/)
  assert.match(step, /--read-kind gap/)
})

test('a day with a named missing origin is never complete', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /if \(coverage\.originsMissing\.length\) \{/)
  assert.match(src, /index\.buses\.sets\[day\]\.complete = false/)
})

// 29 Dec 2026, main reversing its own order an hour later: no repair of a past day. A Go Bus read made today returns
// today's timetable, so filling 2026-12-27 with it would publish today's fares dated the 27th - worse than the gap.
test('a past day is never repaired, and today still can be', () => {
  const days = [
    { day: '2026-12-27', set: set() },
    { day: '2026-12-29', set: set('a') },
    { day: '2026-12-30', set: set('a', 'b') },
  ]
  const plan = planGap({ days, baseline, today: '2026-12-29' })
  assert.equal(plan.day, '2026-12-29', 'the oldest day that has not passed, not the oldest day')
  const tomorrow = planGap({ days: [{ day: '2026-12-27', set: set() }, { day: '2026-12-30', set: set('a') }], baseline, today: '2026-12-29' })
  assert.equal(tomorrow.day, '2026-12-30')
})

test('the workflow cuts the gap at Cairo today, not at the travel day', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const step = yml.slice(yml.indexOf('name: Read the origins the day is missing'), yml.indexOf('name: Merge the train set'))
  assert.match(step, /const today = new Intl\.DateTimeFormat\('en-CA', \{ timeZone: 'Africa\/Cairo'/)
  assert.match(step, /planGap\(\{ days: .*today \}\)/)
})

// `--read-kind` is camelCased by parseArgs, and for a year the code read `args["read-kind"]` - always undefined - so
// every limited pass was a core pass and the gap guard below it never fired. 29 Dec 2026: the gap read of a past day
// was refused by a guard that was supposed to allow exactly that.
test('the read kind is read from the key the parser actually writes', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.equal(src.includes('args["read-kind"]'), false, 'parseArgs camelCases the flag: that key is never set')
  assert.match(src, /const READ_KIND_RAW = String\(args\.readKind \|\| "core"\)\.trim\(\)/)
  assert.match(src, /const PAST_DAY_GAP_REPAIR = String\(args\.readKind \|\| ""\)\.trim\(\) === "gap"/)
})
