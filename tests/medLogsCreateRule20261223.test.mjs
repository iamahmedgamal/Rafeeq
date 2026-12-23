// Owner's decision, 23 Dec 2026: the shared-family feature is gone (removed from the app and the site on 15 Dec), so
// the rules must not open a write on it. The block carried two create rules - `if false` and a detailed one - and
// Firestore ORs them, so the second one decided the outcome. The emulator shows what it really did: on a pro family's
// dose write it reported `false for 'create' @ L514` and an evaluation error on the second statement, so the write was
// denied by accident, not by the rule that says so. One statement now, and it is the one the comment describes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')

const medLogs = (() => {
  const start = rules.indexOf('match /medLogs/{lid} {')
  assert.ok(start > 0, 'the medLogs block is there')
  const end = rules.indexOf('match /audit/{aid}', start)
  return rules.slice(start, end)
})()

test('a child dose has one create rule, and it refuses', () => {
  const creates = medLogs.match(/allow create:/g) || []
  assert.equal(creates.length, 1, 'one create statement, so nothing ORs around the refusal')
  assert.match(medLogs, /allow create: if false;/)
  assert.doesNotMatch(medLogs, /familyHasPro/, 'no write is opened on the frozen feature')
})

test('existing rows stay readable to the family that wrote them', () => {
  // The freeze closes creation and updates; it does not take away the read of what is already recorded.
  assert.match(medLogs, /allow read: if isFamilyMember\(fid\);/)
  assert.match(medLogs, /allow update, delete: if false;/)
})
