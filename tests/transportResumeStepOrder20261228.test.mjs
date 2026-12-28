// 28 Dec 2026: the resume step could never resume, and the reason was the order of two steps.
//
// «Resume from the last checkpoint» reads `steps.dates.outputs.travel`. «Which day this run is for» is the step that
// produces it. The resume step came FIRST, so the expression resolved to an empty string, the lookup ran against
// `buses.sets['']`, and every run answered `skip not-in-checkpoint` - three reads of 2026-12-29 started from zero while
// the checkpoint held 414 rows over 45 origins. The log line named a missing checkpoint; the checkpoint was there.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const workflow = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')

test('the day is decided before anything reads it', () => {
  const dates = workflow.indexOf('- name: Which day this run is for')
  const resume = workflow.indexOf('- name: Resume from the last checkpoint')
  assert.ok(dates > -1 && resume > -1, 'both steps exist')
  assert.ok(dates < resume, 'the step that produces steps.dates.outputs.travel runs before the step that reads it')
})

test('the resume step still reads the travel day it depends on', () => {
  const from = workflow.indexOf('- name: Resume from the last checkpoint')
  const next = workflow.indexOf('- name: ', from + 10)
  const step = workflow.slice(from, next > -1 ? next : undefined)
  assert.match(step, /TRAVEL: \$\{\{ steps\.dates\.outputs\.travel \}\}/)
})
