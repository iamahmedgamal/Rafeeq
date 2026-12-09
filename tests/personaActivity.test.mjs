// A staff member posting under the official رفيق persona kept their own uid, so the comment landed in their own
// commentsCount and paid them points for it. The uid stays (the audit trail must keep who wrote it) and the personal
// activity goes: no counter, no badges, no award. Both halves are pinned here, plus the mirror case, so the exclusion
// cannot quietly swallow a real member's activity.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { personalActivityWrites } from '../server/_personaActivity.js'
import { memberPointsLedgerWrite } from '../server/_pointsLedger.js'

const ROOT = 'projects/demo/databases/(default)/documents'
const profileFields = { commentsCount: 14, points: 23, badges: ['helper_5'], updatedAt: '2026-12-09T00:00:00.000Z' }
const ledger = memberPointsLedgerWrite({ root: ROOT, uid: 'staff-uid', delta: 5, category: 'interaction', reason: 'إضافة تعليق في المجتمع', refId: 'c_1', actor: 'staff-uid', at: '2026-12-09T00:00:00.000Z' })
const spy = () => {
  const calls = []
  return { calls, write: fields => { calls.push(fields); return { update: { name: `${ROOT}/communityProfiles/staff-uid`, fields } } } }
}

test('a persona write moves neither the author counter nor the points', () => {
  const profile = spy()
  const writes = personalActivityWrites(true, { profileWrite: profile.write, profileFields, ledger })
  assert.deepEqual(writes, [], 'a persona write produced personal writes')
  assert.equal(profile.calls.length, 0, 'the author profile was written for a persona post')
})

test('an ordinary write from the same account still moves both', () => {
  const profile = spy()
  const writes = personalActivityWrites(false, { profileWrite: profile.write, profileFields, ledger })
  assert.equal(profile.calls.length, 1, 'an ordinary comment stopped moving the counter')
  assert.equal(profile.calls[0].commentsCount, 14)
  assert.ok(writes.includes(ledger), 'an ordinary comment stopped paying its points')
  assert.equal(writes.length, 2)
})

test('a zero-delta award leaves the ledger alone but still writes the counter', () => {
  const profile = spy()
  const writes = personalActivityWrites(false, { profileWrite: profile.write, profileFields, ledger: null })
  assert.equal(profile.calls.length, 1)
  assert.equal(writes.length, 1)
})

test('both persona-capable writes go through the one decision, and the uid stays the member', () => {
  const source = fs.readFileSync('api/community.js', 'utf8')
  assert.match(source, /import \{ personalActivityWrites \} from '\.\.\/server\/_personaActivity\.js'/)
  // create_post and create_comment each route their profile write and ledger through the helper
  const calls = source.match(/writes\.push\(\.\.\.personalActivityWrites\(official,/g) || []
  assert.equal(calls.length, 2, 'a persona-capable write bypasses the rule')
  assert.ok(!/ownProfileWrite\(profFields\)/.test(source), 'a call site still writes the profile directly')
  // the audit trail keeps the person, and the content is marked as the official persona
  assert.match(source, /uid: user\.uid,\n\s+authorName: official \? 'رفيق'/)
  assert.match(source, /isOfficialRafeeq: official,/)
})

// A number beside «رفيق» is a lie either way: the app's own score (invented) or the staff member's total (the same
// leak, quieter). A persona write therefore carries no points field at all, on a post, on a comment, and on a held
// copy that may later be published.
test('a persona write carries no points field, and the client never attaches one to a persona row', () => {
  const api = fs.readFileSync('api/community.js', 'utf8')
  const spread = api.match(/\.\.\.\(official \? \{\} : \{ authorPoints: nextPoints \}\)/g) || []
  assert.equal(spread.length, 2, 'a persona write still writes an authorPoints field')
  assert.ok(!/^\s+authorPoints: nextPoints,$/m.test(api), 'an unconditional authorPoints field is still there')
  const held = api.match(/status='hold';if\(!official\)\w+\.authorPoints=/g) || []
  assert.equal(held.length, 2, 'a held persona copy gets the author points added back')
  const client = fs.readFileSync('src/components/Community.jsx', 'utf8')
  assert.match(client, /authorPoints: item\.isOfficialRafeeq \? undefined : \(lp\.points \?\? item\.authorPoints\)/)
})
