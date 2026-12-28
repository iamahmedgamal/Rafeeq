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

test('the read is kept whatever the gate said, and only the gate decides publishing', () => {
  // 28 Dec 2026 (main): «القراءة اللي حصلت تتحفظ دايمًا، والقرار إنها تنشر ولا لأ يفضل على main لوحده». This test used to
  // hold the opposite - `if: always() && steps.check.outcome == 'success'` on the commit - and that rule is what lost
  // the 157 bus rows of run 52345020771: the gate refused the short day, so the commit was skipped and the next run
  // resumed from 45 origins instead of 50. What still holds is the part that matters: nothing reaches main on a red gate.
  const check = step('Check the snapshot before anything is published')
  assert.match(check, /id: check/, 'the gate has no id, so no later step can depend on its result')
  const commit = wf.slice(wf.indexOf('- name: Commit the snapshot to the transport-data branch'), wf.indexOf('- name: Publish to main'))
  assert.match(commit, /^\s*if: always\(\)$/m, 'the read is checkpointed even when the gate refused the day')
  assert.ok(!/^\s*if:.*steps\.check\.outcome/m.test(commit), 'the gate decides publishing, not keeping')
  const at = wf.indexOf('- name: Publish to main')
  assert.ok(at > -1, 'the publish step is gone')
  const publish = wf.slice(at, wf.indexOf('- name: Say how short', at))
  assert.match(publish, /steps\.check\.outcome == 'success'/)
  assert.match(publish, /steps\.snapshot\.outputs\.changed == 'true'/)
})

test('the short-day gate still runs last and still names the day', () => {
  assert.match(step('Say how short the day is, after everything it can still write is written'), /--bus-complete/)
})
