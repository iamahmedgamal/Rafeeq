// Deleting a family member takes their medications and their records with them. The old delete path
// stopped at two hundred records and dropped the rest in silence, so a large delete left the remainder
// on the account and the next restore put them back. The batch is a size now, not a ceiling.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TOMBSTONE_BATCH, tombstoneBatches } from '../src/utils/syncDeletion.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('a delete larger than one batch writes every record', () => {
  const rows = Array.from({ length: 250 }, (_, index) => ({ id: `record-${index}` }))
  const batches = tombstoneBatches(rows)
  assert.equal(batches.length, 2)
  assert.equal(batches[0].length, TOMBSTONE_BATCH)
  assert.equal(batches[1].length, 250 - TOMBSTONE_BATCH)
  assert.equal(batches.flat().length, 250, 'nothing is cut at the batch size')
})

test('the delete path walks every batch, and a failed write is queued', () => {
  const source = read('../src/utils/syncDeletion.js')
  assert.equal(/slice\(0,\s*MAX_TOMBSTONES_PER_ACTION\)/.test(source), false, 'no silent ceiling on a delete')
  assert.ok(source.includes('for (const batch of tombstoneBatches(list))'), 'every batch is written')
  assert.ok(source.includes('queuePendingDeletions'), 'a failed write waits on the device instead of being dropped')
})
