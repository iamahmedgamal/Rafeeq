// admin_moderate takes a status from the panel, and `active` was accepted for any item - including one the author had
// deleted themselves (status deleted_by_user, flag deletedByUser). A moderator could therefore put back content the
// member had taken down (independent review).
//
// Only a restore to active is refused. Closing a report as dismissed also sends active, and that has to keep working:
// the report resolves and no status is written at all.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
const start = src.indexOf("if (action === 'admin_moderate') {")
const end = src.indexOf("if (action === 'admin_cleanup_orphan_notifications') {")
const block = src.slice(start, end)

test('moderation refuses to restore content the member deleted themselves', () => {
  assert.ok(start > -1 && end > start)
  assert.match(block, /const authorDeleted = currentContent\.deletedByUser === true \|\| currentContent\.status === 'deleted_by_user'/)
  assert.match(block, /const restoreRefused = authorDeleted && nextStatus === 'active'/)
})

test('a dismissed report on an author-deleted item resolves without writing a status', () => {
  assert.match(block, /if \(restoreRefused && !reportRaw\)/)
  assert.match(block, /const writes=restoreRefused\?\[\]:\[partialUpdateWrite\(moderationRaw\.name,changes/)
  const guard = block.indexOf('if (restoreRefused && !reportRaw)')
  const write = block.indexOf('const writes=restoreRefused?')
  assert.ok(guard > -1 && write > guard, 'the guard runs before the commit')
})
