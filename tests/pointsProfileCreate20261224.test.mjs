// A points award cannot be lost because the member has no profile row yet.
//
// Two non-money paths awarded points with a partial update on communityProfiles/{uid}: a suggestion accepted, a transit
// line approved. A partial update on a document that does not exist fails the whole commit, so a member who earned
// points but never had a profile lost the points and the action that carried them (money path review, item 7,
// 24 December 2026). profilePointsIncrementWrite reads first and decides: a whole new profile carrying the points, or an
// increment on the existing one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { profilePointsIncrementWrite } from '../server/_communityProfile.js'

const name = 'projects/demo/databases/(default)/documents/communityProfiles/u1'
const now = '2026-12-24T10:00:00.000Z'
const respond = (status, body) => async () => ({ ok: status === 200, status, json: async () => body })

test('a member with no profile row gets a whole profile that already carries the points', async () => {
  const write = await profilePointsIncrementWrite({ base: 'https://fs/v1', headers: {}, name, uid: 'u1', points: 7, now, fetcher: respond(404, {}) })
  assert.deepEqual(write.currentDocument, { exists: false }, 'the write does not create the document')
  assert.equal(write.update.name, name)
  const fields = write.update.fields
  assert.ok(fields.points, 'the new profile carries no points')
  assert.equal(fields.points.integerValue ?? fields.points, '7')
  assert.ok(fields.uid, 'the new profile has no uid field')
  assert.ok(fields.displayName, 'the new profile has no display name')
  assert.equal(write.updateTransforms, undefined)
})

test('an existing profile takes an increment and keeps its updateTime guard', async () => {
  const write = await profilePointsIncrementWrite({
    base: 'https://fs/v1', headers: {}, name, uid: 'u1', points: 7, now,
    fetcher: respond(200, { name, updateTime: '2026-12-24T09:00:00.000Z', fields: { points: { integerValue: '3' } } })
  })
  assert.deepEqual(write.currentDocument, { updateTime: '2026-12-24T09:00:00.000Z' }, 'an existing profile is replaced instead of updated under its own updateTime')
  assert.deepEqual(write.updateTransforms, [{ fieldPath: 'points', increment: { integerValue: '7' } }])
  assert.deepEqual(write.updateMask.fieldPaths.sort(), ['uid', 'updatedAt'])
})

test('both award paths go through the helper instead of a bare partial update', () => {
  for (const file of ['server/_suggestions.js', 'server/_transitModeration.js']) {
    const src = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    assert.match(src, /profilePointsIncrementWrite\(\{ base, headers, name: `\$\{path\}\/communityProfiles\//, file + ' does not use the helper')
    assert.doesNotMatch(src, /partialUpdateWrite\(`\$\{path\}\/communityProfiles\/\$\{uid\}`, \{ uid, updatedAt: now \}\)/, file + ' still builds a bare partial update for the points')
  }
})
