// 28 Dec 2026: a step that hangs does not fail, so the clock spends the day in silence.
//
// «Read the trains for tomorrow» sat for 28 minutes on a read that takes 6, and the run had not reached the buses when
// it was killed. Nothing failed, nothing was counted, and the day was gone. Two rules come out of that:
//   - every step that waits on the network carries its own `timeout-minutes`, so a hang becomes a failure with a name;
//   - a read that cannot finish before 23:30 Cairo is not started at all, and a resumed run (minutes of work) is exempt.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const workflow = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')

const step = (name) => {
  const from = workflow.indexOf(`- name: ${name}`)
  assert.ok(from > -1, `step «${name}» exists`)
  const next = workflow.indexOf('\n      - name: ', from + 10)
  return workflow.slice(from, next > -1 ? next : undefined)
}

test('the two reads that wait on the network carry their own ceiling', () => {
  assert.match(step('Read the trains for tomorrow'), /timeout-minutes: 30/)
  assert.match(step('Read the buses for tomorrow'), /timeout-minutes: 150/)
})

test('the job ceiling stays below the sum of the step ceilings, so a hang surfaces inside the run', () => {
  assert.match(workflow, /timeout-minutes: 180/, 'the job still has its own ceiling')
})

test('a read that cannot finish before 23:30 Cairo is refused, and a resumed run is not', () => {
  const guard = step('Too late in the day to start a whole read')
  assert.match(guard, /2130/, 'the 21:30Z cutoff (23:30 Cairo)')
  assert.match(guard, /RESUMED/, 'a resumed run is exempt')
  assert.match(guard, /steps\.resume\.outputs\.resume/)
  assert.match(guard, /exit 1/)
})
