// admin_update_user can set `points` and `manualBadges` on any member, and the users permission is enough to reach it.
// A staffer holding that permission could open their own row in the panel and award their account 10,000,000 points -
// and with them every badge that reads the points. admin_grant_pro already refuses to grant Pro to yourself; the points
// editor had no such line (independent review).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')

function block(name) {
  const start = src.indexOf(`if (action === '${name}') {`)
  assert.ok(start > -1, `${name} handler is missing`)
  return src.slice(start, start + 8000)
}

test('admin_update_user refuses to change your own points or badges', () => {
  const body = block('admin_update_user')
  assert.match(body, /if \(staff\.uid && staff\.uid === targetUid && \(points !== undefined \|\| manualBadges !== undefined\)\)/)
  const guard = body.indexOf('staff.uid === targetUid')
  const write = body.indexOf('points: nextPts')
  assert.ok(guard > -1 && write > guard, 'the guard runs before the profile write')
})

test('admin_grant_pro keeps the same guard, so the two admin paths agree', () => {
  assert.match(block('admin_grant_pro'), /if \(!staff\.uid \|\| staff\.uid === targetUid\)/)
})
