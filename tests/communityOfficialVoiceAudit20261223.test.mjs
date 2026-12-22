// Speaking as «رفيق» was gated on a permission but left no record: a persona post or comment was indistinguishable,
// afterwards, from one a member wrote. Two halves of the same P0 (Muse, 22 Dec 2026): the permission is the community
// one (canSpeakAsOfficial, tested in communityAdminPermissions20261221), and every persona write now carries an audit
// row in the same commit as the write, so the app's own voice can be traced to the person who used it.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { officialVoiceAudit } from '../api/community.js'

const source = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')

test('a persona write carries who spoke, what it was and where', () => {
  const write = officialVoiceAudit({
    root: 'projects/demo/databases/(default)/documents',
    by: 'staff@example.test',
    action: 'official_post',
    targetId: 'p_1',
    postId: 'p_1',
    room: 'school'
  })
  assert.equal(write.currentDocument.exists, false, 'the audit row is created, never merged into an existing one')
  assert.match(write.update.name, /\/auditLog\/[0-9a-f-]{36}$/)
  const fields = write.update.fields
  assert.equal(fields.by.stringValue, 'staff@example.test')
  assert.equal(fields.action.stringValue, 'official_post')
  assert.equal(fields.targetId.stringValue, 'p_1')
  assert.equal(fields.room.stringValue, 'school')
  assert.ok(fields.ts.stringValue, 'the row says when')
})

test('both persona paths write the audit row, in the same commit as the post and the comment', () => {
  assert.match(source, /if \(official\) writes\.push\(officialVoiceAudit\(\{[\s\S]{0,300}?action: 'official_post'/)
  assert.match(source, /if \(official\) writes\.push\(officialVoiceAudit\(\{[\s\S]{0,300}?action: 'official_comment'/)
  // The row goes into the same `writes` array the commit sends: it is added before the commit request is issued, not by a
  // second best-effort call after it that can fail on its own.
  for (const action of ['official_post', 'official_comment']) {
    const at = source.indexOf(`action: '${action}'`)
    const commit = source.indexOf('await fetch(`${base}:commit`', at)
    assert.ok(at > 0 && commit > at, `${action}: the audit row is pushed into the same writes array before the commit is sent`)
  }
})

test('the official voice still needs the community permission, not any staff row', () => {
  const start = source.indexOf('export async function canSpeakAsOfficial')
  const body = source.slice(start, source.indexOf('async function isStaffOrOwner'))
  assert.match(body, /perms\.community === true/, 'any staff permission must not open the app’s own voice')
  assert.doesNotMatch(body, /Object\.values\(perms\)\.some/)
})
