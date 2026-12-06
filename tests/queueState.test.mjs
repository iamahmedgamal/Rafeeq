import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { queueStateLabel, withDeadline } from '../src/admin/queueState.js'

const source = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

// The live panel showed six queue rows reading «لسه ما اتحمّلش · التحميل عند الطلب، اضغط تحميل البيانات لما تحتاجه»
// while the queues family had already been attempted. A failed read that reads as "not requested yet" tells the
// person to press a button this screen does not have.
test('a failed or stalled queues family reads as its own state, not as not-requested', () => {
  assert.equal(queueStateLabel(undefined, 'error'), 'error')
  assert.equal(queueStateLabel(undefined, 'timeout'), 'timeout')
  assert.equal(queueStateLabel(undefined, 'quota'), 'quota')
  assert.equal(queueStateLabel(undefined, 'loading'), 'loading')
  assert.equal(queueStateLabel(undefined, 'forbidden'), 'forbidden')
  // Only a family that never ran, or one that settled cleanly, keeps the not-requested wording.
  assert.equal(queueStateLabel(undefined, 'not_requested'), 'not_requested')
  assert.equal(queueStateLabel(undefined, 'settled'), 'not_requested')
  assert.equal(queueStateLabel(undefined, undefined), 'not_requested')
  // A per-row state always wins over the family's.
  assert.equal(queueStateLabel('ready', 'error'), 'ready')
})

test('a family that never settles is cut off instead of holding the ones behind it', async () => {
  const fast = await withDeadline(Promise.resolve({ state: 'settled', value: 3 }), 50)
  assert.equal(fast.state, 'settled')
  assert.equal(fast.value, 3)
  assert.equal(fast.timedOut, undefined)
  const stalled = await withDeadline(new Promise(() => {}), 30)
  assert.equal(stalled.state, 'timeout')
  assert.equal(stalled.timedOut, true)
})

test('the overview runs the auto-load under a deadline and no longer collapses the reason', () => {
  assert.match(source, /withDeadline\(loadFamily\(id\)\)/)
  assert.match(source, /queueStateLabel\(count\?\.state, familyStates\.queues\?\.state\)/)
  assert.doesNotMatch(source, /familyStates\.queues\?\.state==='loading'\?'loading':'not_requested'/)
  assert.match(source, /state:'timeout'/)
})
