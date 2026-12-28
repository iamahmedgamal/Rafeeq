// 28 Dec 2026: the hourly step printed "deletion queue: executed 0" and nothing else, so an empty queue and a queue
// nobody could reach looked identical in the log. The run now prints what the queue holds, and a tick that had due work
// and executed none of it fails instead of passing quietly.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const handler = readFileSync('api/account.js', 'utf8')
const script = readFileSync('scripts/advance-deletions.mjs', 'utf8')

test('the run_deletions answer carries the queue state, not only what this tick did', () => {
  for (const field of ['seen: rows.length', 'states: byState', 'dueNow', 'oldestWaiting']) {
    assert.ok(handler.includes(field), `the answer must carry ${field}`)
  }
  assert.match(handler, /const dueNow = waiting\.filter\(row => Date\.parse\(row\.scheduledFor\) <= now\.getTime\(\)\)\.length/)
  assert.match(handler, /const oldestWaiting = waiting\.map\(row => String\(row\.scheduledFor \|\| ''\)\)/)
})

test('the workflow step prints that state on every run', () => {
  assert.match(script, /deletion queue state: seen \$\{seen\} · due now \$\{dueNow\}/)
  assert.match(script, /oldest waiting \$\{oldest \|\| '\(none\)'\}/)
})

test('due work that did not execute fails the run, while an empty queue stays green', () => {
  assert.match(script, /if \(dueNow > 0 && counts\.executed === 0\) fail\(/, 'a due request that did not run must fail the step')
  assert.ok(!/if \(counts\.executed === 0\) fail\(/.test(script), 'an empty queue must not fail the step')
})
