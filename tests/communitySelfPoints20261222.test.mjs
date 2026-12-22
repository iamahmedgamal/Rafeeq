// admin_update_user can set `points` and `manualBadges` on any member, and the users permission is enough to reach it.
// A staffer holding that permission could open their own row in the panel and award their account 10,000,000 points -
// and with them every badge that reads the points. admin_grant_pro already refuses to grant Pro to yourself.
//
// The guard compares with what is stored rather than looking at whether the field was sent, because the panel posts the
// whole row: a staffer editing only their own display name must still be allowed.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')

function block(name) {
  const start = src.indexOf(`if (action === '${name}') {`)
  assert.ok(start > -1, `${name} handler is missing`)
  return src.slice(start, start + 9000)
}

test('admin_update_user compares points and badges with the stored profile', () => {
  const body = block('admin_update_user')
  assert.match(body, /const pointsChanged = points !== undefined && \(Number\(points\) \|\| 0\) !== \(Number\(cur\.points\) \|\| 0\)/)
  assert.match(body, /const badgesChanged = manualBadges !== undefined/)
  assert.match(body, /if \(\(pointsChanged \|\| badgesChanged\) && \(!staff\.uid \|\| staff\.uid === targetUid\)\)/)
})

test('the guard runs after the profile read and before any write, and is fail-closed without a staff uid', () => {
  const body = block('admin_update_user')
  const read = body.indexOf('const cur = currentRaw ?')
  const guard = body.indexOf('if ((pointsChanged || badgesChanged)')
  const write = body.indexOf('const writes = claim.writes')
  assert.ok(read > -1 && guard > read, 'the stored profile is known before the comparison')
  assert.ok(write > guard, 'the guard runs before the write')
  assert.ok(!/if \(staff\.uid && staff\.uid === targetUid && \(points !== undefined/.test(body), 'the presence-only guard is gone')
})

test('admin_grant_pro keeps its own guard, so the two admin paths agree', () => {
  assert.match(block('admin_grant_pro'), /if \(!staff\.uid \|\| staff\.uid === targetUid\)/)
})
