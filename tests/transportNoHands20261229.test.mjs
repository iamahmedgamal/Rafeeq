// 29 Dec 2026: the nightly is supposed to run for years without anyone opening anything, and it did not.
//
// Measured on this repository that day: `transport-daily`'s daily cron fired ONCE in six days (99 minutes late when it
// did), and `transport-clock`'s twenty-minute cron delivered about 8% of its ticks. The schedule is the failure, not the
// code - so the day has to be reachable from more than one place, and none of those places may be a person.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import yaml from 'js-yaml'

const read = name => yaml.load(readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8'))
const triggers = doc => Object.keys(doc.on || doc[true] || {})

test('the day is reachable without a human dispatch', () => {
  const daily = read('transport-daily.yml')
  const clock = read('transport-clock.yml')
  const wake = read('transport-wake.yml')
  // The nightly itself carries a cron (the first belt) ...
  assert.ok((daily.on.schedule || []).length > 0, 'the nightly has its own clock')
  // ... the clock decides from the published index and dispatches it ...
  assert.ok((clock.on.schedule || []).length > 0, 'the clock has a clock')
  // ... and the wake asks the clock again on every push and after every transport run, which is the trigger that does
  // not depend on GitHub's scheduler at all.
  assert.ok(triggers(wake).includes('push'), 'a push wakes the clock')
  assert.ok(triggers(wake).includes('workflow_run'), 'a finished transport run wakes the clock')
  const watched = wake.on.workflow_run.workflows
  assert.ok(watched.includes('transport daily'), 'the daily waking the clock is how a failed night is retried the same day')
  assert.ok(watched.includes('transport guard'), 'and so is the guard')
  assert.ok(!watched.includes('transport clock'), 'the clock must never wake itself')
})

test('the wake decides nothing: it asks the one clock that decides', () => {
  const wake = read('transport-wake.yml')
  const run = wake.jobs.wake.steps.map(step => step.run || '').join('\n')
  assert.match(run, /gh workflow run transport-clock\.yml/)
  // No second copy of the queue rule: the wake must not dispatch the nightly itself.
  assert.doesNotMatch(run, /transport-daily\.yml/)
})

test('every automatic trigger the day relies on is named here, so one going quiet is a test failure', () => {
  const daily = read('transport-daily.yml')
  const clock = read('transport-clock.yml')
  const guard = read('transport-guard.yml')
  assert.deepEqual(clock.on.schedule.map(s => s.cron), ['*/20 * * * *'])
  assert.deepEqual(daily.on.schedule.map(s => s.cron), ['45 4 * * *'])
  assert.ok(guard.on.schedule.length >= 2, 'the guard checks the served days more than once a day')
})
