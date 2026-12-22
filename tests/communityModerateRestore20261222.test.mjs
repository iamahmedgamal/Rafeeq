// admin_moderate takes a status from the panel, and `active` was accepted for any item - including one the author had
// deleted themselves (status `deleted_by_user`, flag deletedByUser). A moderator could therefore put back content the
// member had taken down, which is the member's decision being undone by someone else (independent review).
//
// Moderation may still delete; it may not restore a member's own deletion.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
const start = src.indexOf("if (action === 'admin_moderate') {")
const end = src.indexOf("if (action === 'admin_cleanup_orphan_notifications') {")
const block = src.slice(start, end)

test('moderation refuses to restore content the member deleted themselves', () => {
  assert.ok(start > -1 && end > start)
  assert.match(
    block,
    /if \(nextStatus !== 'deleted' && \(currentContent\.deletedByUser === true \|\| currentContent\.status === 'deleted_by_user'\)\)/
  )
})

test('the refusal is before the write, and deleting is still allowed', () => {
  const guard = block.indexOf('currentContent.deletedByUser === true')
  const write = block.indexOf('const writes=[partialUpdateWrite(moderationRaw.name,changes')
  assert.ok(guard > -1 && write > guard, 'the guard runs before the commit')
  assert.ok(block.includes("nextStatus !== 'deleted'"), 'a moderation delete is not blocked by this rule')
})
