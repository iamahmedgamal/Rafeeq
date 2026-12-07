import test from 'node:test'
import assert from 'node:assert/strict'
import { REVISION_UNREAD, START_INVALID, saveBlockedReason } from '../src/admin/hijriSaveGate.js'

// The screen said «الحفظ موقوف لحد ما يتقرأ» when the revision was missing, and then left the save button enabled so
// the write went to the server with a null revision. The sentence and the button now agree.

test('an unread revision blocks the save even with a valid date', () => {
  assert.equal(saveBlockedReason(null, '2026-12-02'), REVISION_UNREAD)
  assert.equal(saveBlockedReason(undefined, '2026-12-02'), REVISION_UNREAD)
  assert.equal(saveBlockedReason('', '2026-12-02'), REVISION_UNREAD)
})

test('a read revision with no valid date asks for the date', () => {
  assert.equal(saveBlockedReason('rev-7', ''), START_INVALID)
})

test('nothing blocks when both are present', () => {
  assert.equal(saveBlockedReason('rev-7', '2026-12-02'), '')
})
