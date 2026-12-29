// 29 Dec 2026: the train read was tied to the bus day - it ran only when `travel > pass`. So a run that read its own
// day skipped the trains, and the 29th's set (14,204 rows, read and merged on the 28th) was gone with the branch.
// The loss is permanent: ENR refuses a travel date that has already begun, so a day read on its own day can never be
// recovered. A data step tied to another step's day loses its data the moment that one falls behind. Every step reads
// its own day (main, 29 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import yaml from 'js-yaml'
import { trainReadDay } from '../scripts/readPlan.mjs'

const wf = yaml.load(readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8'))
const job = wf.jobs[Object.keys(wf.jobs)[0]]
const steps = job.steps
const stepWith = (fragment) => steps.find(s => typeof s.run === 'string' && s.run.includes(fragment))
const stepById = (id) => steps.find(s => s.id === id)

test('a run whose bus day is behind still reads trains - the case that broke on 29 Dec', () => {
  // The run that failed: it is 29 Dec (pass), the bus day it chose is 29 Dec (travel), and the trains are for the 30th.
  const late = trainReadDay({ tomorrow: '2026-12-30', travel: '2026-12-29', pass: '2026-12-29' })
  assert.equal(late.day, '2026-12-30', 'the train day is tomorrow, not the bus day')
  assert.equal(late.possible, true, 'a bus day that is not ahead of the pass must not stop the train read')
  // And the gate asks a different question: a day read on its own day owes no train set, so it can still publish.
  assert.equal(late.busDayOwesTrains, false, 'the 29th, read on the 29th, owes no trains and must not be blocked')
  // A day still in the future does owe one - and this run reads it, because the read follows the clock, not the buses.
  const ahead = trainReadDay({ tomorrow: '2026-12-30', travel: '2026-12-30', pass: '2026-12-29' })
  assert.equal(ahead.day, '2026-12-30')
  assert.equal(ahead.busDayOwesTrains, true)
  // The old rule, kept here as the thing that must stay false: `travel > pass`.
  assert.equal('2026-12-29' > '2026-12-29', false)

  // And the ordinary night, where the two days happen to agree, still reads the same day.
  const normal = trainReadDay({ tomorrow: '2026-12-29', travel: '2026-12-29', pass: '2026-12-28' })
  assert.equal(normal.day, '2026-12-29')
  assert.equal(normal.possible, true)
  assert.equal(normal.followsBusDay, true)
})

test('the train day never depends on the bus day', () => {
  const days = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2027-01-01']
  for (const travel of days) {
    const r = trainReadDay({ tomorrow: '2026-12-31', travel, pass: '2026-12-30' })
    assert.equal(r.day, '2026-12-31', `travel ${travel} must not move the train day`)
    assert.equal(r.possible, true)
  }
})

test('the workflow reads, merges and gates the trains on the train day, not the bus day', () => {
  const read = stepById('trains')
  assert.ok(read, 'the ENR read step exists')
  assert.match(read.run, /--travel-date "\$\{\{ steps\.dates\.outputs\.train \}\}"/)
  assert.doesNotMatch(read.run, /--travel-date "\$\{\{ steps\.dates\.outputs\.travel \}\}"/)

  const merge = stepWith('merge-train-set.mjs')
  assert.ok(merge, 'the merge step exists')
  assert.match(merge.run, /--travel-date "\$\{\{ steps\.dates\.outputs\.train \}\}"/)

  const dates = stepById('dates')
  assert.ok(dates, 'the dates step exists')
  assert.match(dates.run, /trainReadDay\(/, 'the rule comes from the module the test reads')
  assert.doesNotMatch(dates.run, /trainsPossible/, 'the old travel-based possibility gate must not come back')
  assert.match(dates.run, /trainsDue='/, 'the gate gets its own output')
  const gate = stepWith('--require-trains')
  assert.ok(gate, 'the snapshot gate passes a train requirement')
  assert.match(gate.run, /steps\.dates\.outputs\.trainsDue == 'true'/)
})
