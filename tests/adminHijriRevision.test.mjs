// A save that always answers 409 is the same as no save at all. The client used to send the SDK's Timestamp
// object as baseRevision; the server compares it against the REST API's updateTime string with a strict !==,
// so the two could never match. These pin the comparison and the source of the string the screen sends.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { revisionMatches } = await import('../server/_hijriMonthsApi.js')

test('the revision the server holds is the revision the client must echo', () => {
  const revision = '2026-12-10T20:00:00.123456Z'
  assert.equal(revisionMatches(revision, revision), true, 'the same string saves')
  assert.equal(revisionMatches(revision, { seconds: 1796990400, nanoseconds: 123456000 }), false, 'an SDK Timestamp object never matches')
  assert.equal(revisionMatches(null, null), true, 'a first write has no revision on either side')
  assert.equal(revisionMatches(revision, null), false, 'a missing baseRevision is a conflict, not a pass')
  assert.equal(revisionMatches(null, revision), false)
})

test('the screen sends a string revision, never snapshot.updateTime', () => {
  const source = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /snapshot\.updateTime/, 'the SDK Timestamp is not the revision any more')
  assert.match(source, /action: 'hijri_month_revision'/, 'the revision comes from the server')
  assert.match(source, /setRevision\(head\.ok \? head\.revision \|\| null : null\)/, 'and it is the server string or nothing')
  assert.match(source, /baseRevision: revision/, 'the save echoes it back')
  assert.match(source, /baseRevision: revision/, 'the revert echoes it back too')
})

test('the server answers the revision as a string on its own action', () => {
  const source = readFileSync(new URL('../server/_hijriMonthsApi.js', import.meta.url), 'utf8')
  assert.match(source, /action === 'hijri_month_revision'/, 'the action is routed')
  assert.match(source, /revision: months\.revision \|\| null/, 'and answers the store string')
  assert.match(source, /if \(!revisionMatches\(months\.revision, baseRevision\)\)/, 'the guard uses the shared comparison')
})
