// A red read must not cost the rows it did read.
//
// 25 Dec 2026: the reader now fails when a station pair does not answer, which is right - but a failing step skips every
// later step by default, so the merge, the gate, the commit and the publish would all be skipped and the day would stay
// short on main. The failure is about the pairs that did not answer, not about the rows that did.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const wf = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')

const step = name => {
  const at = wf.indexOf(`- name: ${name}`)
  assert.ok(at > -1, `step not found: ${name}`)
  return wf.slice(at, at + 900)
}

test('the merge, the gate and the bundle run even when the read ended red', () => {
  assert.match(step('Merge the train set into the index'), /if: always\(\)/)
  assert.match(step('Check the snapshot before anything is published'), /if: always\(\)/)
  assert.match(step('Copy the published days into the app bundle'), /if: always\(\)/)
})

test('nothing is committed or published unless the gate passed', () => {
  const check = step('Check the snapshot before anything is published')
  assert.match(check, /id: check/, 'the gate has no id, so no later step can depend on its result')
  const commit = step('Commit the snapshot to the transport-data branch')
  assert.match(commit, /if: always\(\) && steps\.check\.outcome == 'success'/)
  const at = wf.indexOf('- name: Publish to main')
  assert.ok(at > -1, 'the publish step is gone')
  const publish = wf.slice(at, wf.indexOf('- name: Say how short', at))
  assert.match(publish, /steps\.check\.outcome == 'success'/)
  assert.match(publish, /steps\.snapshot\.outputs\.changed == 'true'/)
})

test('the short-day gate still runs last and still names the day', () => {
  assert.match(step('Say how short the day is, after everything it can still write is written'), /--bus-complete/)
})
