// The train sets have always had to say whether they are complete; the bus sets never did. So a bus day that declared
// itself short walked through the gate and a green run kept it invisible: on 24 December 2026 the 25th was published
// complete:false, 532 rows over 67 origins against 1,424 over 100, and run 51476396411 finished success.
//
// The check now reads the bus flag too, behind --bus-complete, and the message names the day, both counts and the
// origins that did not come back - a red that says what to re-read instead of the word "incomplete" (Ahmed, 24 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { busCompletenessProblems } from '../scripts/busCompleteness.mjs'

const origin = (operator, name) => ({ operator, origin: name, file: `${name}.json`, rows: 1 })
const day = (total, names, complete, operator = 'Go Bus') => ({
  travelDate: '2026-12-25',
  total,
  complete,
  origins: names.map(name => origin(operator, name)),
})
const sets = () => ({
  '2026-12-24': day(1424, ['الجيزة', 'رمسيس', 'دهب'], true),
  '2026-12-25': day(670, ['رمسيس', 'دهب'], false),
})

test('off the flag the gate says nothing, so the publish path keeps its rules', () => {
  assert.deepEqual(busCompletenessProblems(sets()), [])
  assert.deepEqual(busCompletenessProblems(sets(), { require: false }), [])
})

test('a short bus day names the counts and the origins that did not come back', () => {
  const problems = busCompletenessProblems(sets(), { require: true })
  assert.equal(problems.length, 1)
  const said = problems[0]
  assert.match(said, /2026-12-25/)
  assert.match(said, /670 rows over 2 origins/)
  assert.match(said, /1424 rows over 3 on 2026-12-24/)
  assert.match(said, /1 origin\(s\) did not come back/)
  assert.match(said, /الجيزة/, 'the origin that is missing is named')
  assert.ok(!said.includes('دهب'), 'an origin that did come back is not named as missing')
})

test('a whole day passes, and a day that does not say whether it is whole fails differently', () => {
  const whole = sets()
  whole['2026-12-25'] = day(1424, ['الجيزة', 'رمسيس', 'دهب'], true)
  assert.deepEqual(busCompletenessProblems(whole, { require: true }), [])
  const silent = sets()
  delete silent['2026-12-25'].complete
  const said = busCompletenessProblems(silent, { require: true })
  assert.equal(said.length, 1)
  assert.match(said[0], /does not say whether it is complete/)
})

test('the daily pipeline runs it after everything it can still write, and the pre-publish gate does not', () => {
  const daily = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const flagged = 'node scripts/check-transport-snapshot.mjs --bus-complete'
  assert.ok(daily.includes(flagged), 'the nightly run does not check bus completeness')
  assert.ok(daily.indexOf(flagged) > daily.indexOf('sync-bundle-transport.mjs'), 'it runs after the bundle sync')
  assert.ok(daily.indexOf(flagged) > daily.indexOf('gen-transport-operators.mjs'), 'and after the operator file is written')
  assert.ok(daily.indexOf(flagged) > daily.indexOf('git push origin HEAD:main'), 'and after the publish, so a short day still gets its files')
  assert.ok(daily.includes('run: node scripts/check-transport-snapshot.mjs --against HEAD'), 'the pre-publish gate changed')
  assert.ok(!daily.includes('--against HEAD --bus-complete'), 'the completeness check entered the publish path')
})

test('the nightly bus read keeps the pace that has actually produced a whole day', () => {
  // The fetcher is sequential: one pair, then sleep(PACE_MS). So the workflow's --pace IS the request rate.
  // Measured, 24 Dec 2026: run 51219569309 read the 24th at 400 ms and finished complete (1,424 rows over 100 origins)
  // in 83 of the job's 180 minutes. Run 51492008967 read the 25th at 1200 ms, took 151 minutes - 84% of the cap - and
  // the day was still short at 89 origins. Pace is not the variable that explains a short day, and a slower read eats
  // the margin that turns an overrun into a lost day.
  const daily = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const pace = Number((daily.match(/refresh-transport-prices\.mjs --pace (\d+)/) || [])[1])
  assert.equal(pace, 400, `the nightly read paces at ${pace} ms; 400 is the measured one`)
  assert.ok(!/--pace 1200/.test(daily), 'the unproven 1200 pace is back in the nightly run')
})
